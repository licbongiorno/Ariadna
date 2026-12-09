// ============================================================
// Direcciones automáticas: sugerencias mientras se escribe,
// dirección a partir de un punto del mapa y localidad detectada.
// Usa Photon (OpenStreetMap, gratuito, pensado para autocompletar).
// ============================================================
import { LOCALIDADES } from "./config.js";
import { fold, detectLocalidad } from "./utils.js";

const PHOTON = "https://photon.komoot.io";
// Sesgo hacia el valle de Paravachasca; el recuadro incluye Córdoba capital.
const BIAS = { lat: -31.66, lon: -64.43 };
const BBOX = "-65.3,-32.4,-63.8,-31.0";

const cache = new Map();

async function getJSON(url, signal) {
  if (cache.has(url)) return cache.get(url);
  const res = await fetch(url, { signal, headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error("photon " + res.status);
  const data = await res.json();
  cache.set(url, data);
  return data;
}

/** Busca la localidad del valle que corresponde a las propiedades de OSM. */
function localidadDe(pr) {
  const cands = [pr.city, pr.town, pr.village, pr.locality, pr.district, pr.county, pr.name].filter(Boolean);
  for (const c of cands) {
    const hit = LOCALIDADES.find((l) => fold(l) === fold(c)) || detectLocalidad(c);
    if (hit) return hit;
  }
  return pr.city || pr.town || pr.village || pr.locality || pr.county || "";
}

function featureToPlace(f, typed = "") {
  const pr = f.properties || {};
  const [lng, lat] = f.geometry?.coordinates || [];
  const isStreet = pr.osm_key === "highway" || pr.type === "street";
  const street = pr.street || (isStreet ? pr.name : "");
  // OSM no siempre tiene la altura: si la persona la escribió, la conservamos.
  const typedNum = (String(typed).match(/\b(\d{1,5})\b/) || [])[1] || "";
  const number = pr.housenumber || (street ? typedNum : "");
  const poi = !isStreet && pr.name && pr.name !== street ? pr.name : "";
  const direccion = [street, number].filter(Boolean).join(" ") || poi || pr.name || "";
  const localidad = localidadDe(pr);
  return {
    nombre: poi,
    direccion,
    localidad,
    lat, lng,
    exacto: !!pr.housenumber || !!poi,
    label: [poi, [street, number].filter(Boolean).join(" "), localidad, pr.state && pr.state !== localidad ? pr.state : ""].filter(Boolean).join(", ")
  };
}

/** Sugerencias para lo que la persona va escribiendo. */
export async function suggest(text, { signal, near } = {}) {
  const q = String(text).trim();
  if (q.length < 3) return [];
  const bias = near || BIAS;
  const base = `${PHOTON}/api/?limit=6&lat=${bias.lat}&lon=${bias.lon ?? bias.lng}`;
  let data = await getJSON(`${base}&bbox=${BBOX}&q=${encodeURIComponent(q)}`, signal);
  if (!data?.features?.length) data = await getJSON(`${base}&q=${encodeURIComponent(q + ", Argentina")}`, signal);
  const seen = new Set();
  return (data.features || [])
    .filter((f) => (f.properties?.countrycode || "AR").toUpperCase() === "AR")
    .map((f) => featureToPlace(f, q))
    .filter((p) => p.direccion && Number.isFinite(p.lat) && !seen.has(p.label) && seen.add(p.label));
}

/** Dirección aproximada de un punto (al tocar el mapa o usar "mi ubicación"). */
export async function reverse(lat, lng) {
  try {
    const data = await getJSON(`${PHOTON}/reverse?lat=${lat.toFixed(6)}&lon=${lng.toFixed(6)}&limit=1`);
    const f = data?.features?.[0];
    return f ? featureToPlace(f) : null;
  } catch { return null; }
}

/**
 * Convierte un <input> en buscador con sugerencias accesibles (combobox ARIA).
 * onPick(place) se llama al elegir una sugerencia.
 */
export function attachAutocomplete(input, { onPick, near } = {}) {
  const wrap = document.createElement("div");
  wrap.className = "ac";
  input.parentNode.insertBefore(wrap, input);
  wrap.appendChild(input);
  const list = document.createElement("ul");
  const listId = input.id + "-sugerencias";
  list.id = listId; list.className = "ac__list"; list.setAttribute("role", "listbox"); list.hidden = true;
  wrap.appendChild(list);
  input.setAttribute("role", "combobox");
  input.setAttribute("aria-autocomplete", "list");
  input.setAttribute("aria-controls", listId);
  input.setAttribute("aria-expanded", "false");
  input.setAttribute("autocomplete", "off");

  let items = [], active = -1, timer = 0, ctrl = null;
  const close = () => { list.hidden = true; input.setAttribute("aria-expanded", "false"); active = -1; input.removeAttribute("aria-activedescendant"); };
  const highlight = (i) => {
    active = i;
    [...list.children].forEach((li, k) => li.setAttribute("aria-selected", String(k === i)));
    if (i >= 0) input.setAttribute("aria-activedescendant", `${listId}-${i}`);
  };
  const pick = (i) => { const p = items[i]; if (!p) return; close(); onPick?.(p); };
  const render = (status) => {
    list.innerHTML = "";
    if (status) {
      const li = document.createElement("li"); li.className = "ac__status"; li.textContent = status; list.appendChild(li);
    }
    items.forEach((p, i) => {
      const li = document.createElement("li");
      li.id = `${listId}-${i}`; li.setAttribute("role", "option"); li.className = "ac__item";
      const strong = document.createElement("strong"); strong.textContent = p.nombre || p.direccion;
      const small = document.createElement("small"); small.textContent = p.label.replace((p.nombre || p.direccion) + ", ", "");
      li.append(strong, small);
      li.addEventListener("pointerdown", (e) => { e.preventDefault(); pick(i); });
      list.appendChild(li);
    });
    list.hidden = !items.length && !status;
    input.setAttribute("aria-expanded", String(!list.hidden));
  };

  input.addEventListener("input", () => {
    clearTimeout(timer); ctrl?.abort();
    const q = input.value;
    if (q.trim().length < 3) { items = []; close(); return; }
    timer = setTimeout(async () => {
      ctrl = new AbortController();
      items = []; render("Buscando…");
      try { items = await suggest(q, { signal: ctrl.signal, near: near?.() }); render(items.length ? "" : "Sin sugerencias: podés dejarla escrita y marcarla en el mapa."); }
      catch (e) { if (e.name !== "AbortError") { items = []; render("No pudimos buscar sugerencias ahora."); } }
    }, 280);
  });
  input.addEventListener("keydown", (e) => {
    if (list.hidden || !items.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); highlight((active + 1) % items.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); highlight((active - 1 + items.length) % items.length); }
    else if (e.key === "Enter" && active >= 0) { e.preventDefault(); pick(active); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
  });
  input.addEventListener("blur", () => setTimeout(close, 150));
  return { close };
}

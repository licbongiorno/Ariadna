// ============================================================
// Ariadna · aplicación principal
// ============================================================
import { firebaseConfig, FIREBASE_VERSION, CATEGORIAS, LOCALIDADES, LS, MAP_CENTER } from "./config.js";
import {
  esc, fold, normalizeWhatsApp, formatWhatsApp, whatsappLink, safeUrl, safeEmail, initials, avatarColor,
  distanceKm, debounce, splitList, normalizeProfesional, modalidadLabel, modalidadLegacy, edadesLabel,
  formatosLabel, filterProfesionales, sortProfesionales, EXTRAS, EXTRAS_KEYS, FRANJAS, completitud,
  armarMensaje, whatsappTextLink, MSG_PARA, MSG_HORARIO, primerNombre, diasSinConfirmar, confirmadoTexto,
  detectLocalidad, safeGoogleMaps, profilePath, nearestKm, avatarHTML, fotoUrl, canonObra, canonObras, suggestObras, richText, plainText
} from "./utils.js";
import { loadLeaflet, createMap, terracottaIcon, geocode } from "./map.js";
import { attachAutocomplete, reverse } from "./places.js";
import { renderShare } from "./share.js";
import { createPhotoPicker } from "./photo.js";
import { combinaciones, listadoPath, colecciones } from "./seo.js";

const FB = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}`;
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// ------------------------------------------------------------
// Estado
// ------------------------------------------------------------
const state = {
  all: [],              // todos los profesionales normalizados
  filters: { q: "", cat: "", mod: "", pub: "", fmt: "", loc: "", obra: "", extra: "", hor: "" },
  sort: "random",
  view: "list",
  here: null,           // ubicación del usuario (sólo en memoria)
  seed: getSeed(),
  saved: new Set(readJSON(LS.saved, [])),
  prefs: readJSON(LS.prefs, { nombre: "", mensaje: "" }),
  user: null,
  isAdmin: false,
  loaded: false,
  urlReady: false
};

let fs = null;          // módulo firestore + db
let authApi = null;     // módulo auth + instancia
let firebaseApp = null;

// ------------------------------------------------------------
// Helpers de almacenamiento local
// ------------------------------------------------------------
function readJSON(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
}
function writeJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* modo privado / lleno */ }
}
function getSeed() {
  try {
    let s = sessionStorage.getItem(LS.seed);
    if (!s) { s = String(Math.floor(Math.random() * 1e9)); sessionStorage.setItem(LS.seed, s); }
    return s;
  } catch { return "1"; }
}

// ------------------------------------------------------------
// Toasts
// ------------------------------------------------------------
function toast(msg, { type = "ok", action = null, timeout = 4000 } = {}) {
  const el = document.createElement("div");
  el.className = `toast${type === "error" ? " toast--error" : ""}`;
  el.setAttribute("role", type === "error" ? "alert" : "status");
  el.textContent = msg;
  if (action) {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = action.label;
    b.addEventListener("click", () => { action.run(); el.remove(); });
    el.appendChild(b);
  }
  $("#toasts").appendChild(el);
  if (timeout) setTimeout(() => el.remove(), timeout);
  return el;
}

// ------------------------------------------------------------
// Diálogos con soporte para el botón "atrás" del celular
// ------------------------------------------------------------
const dialogStack = [];
let skipPop = 0;

function openDialog(dlg, url) {
  if (dlg.open) return;
  dlg.showModal();
  dialogStack.push(dlg.id);
  history.pushState({ dlg: dlg.id }, "", url ?? location.href);
}

function closeDialog(dlg) { if (dlg.open) dlg.close(); }

$$("dialog").forEach((dlg) => {
  dlg.addEventListener("close", () => {
    const i = dialogStack.lastIndexOf(dlg.id);
    if (i !== -1) dialogStack.splice(i, 1);
    if (history.state?.dlg === dlg.id) { skipPop++; history.back(); }
    if (dlg.id === "dlg-ficha") document.title = "Red Ariadna · Salud Mental Paravachasca";
  });
  // Cerrar tocando fuera del cuadro
  dlg.addEventListener("click", (e) => { if (e.target === dlg) closeDialog(dlg); });
  dlg.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) closeDialog(dlg); });
});

window.addEventListener("popstate", () => {
  if (skipPop > 0) { skipPop--; return; }
  const top = dialogStack[dialogStack.length - 1];
  if (top && history.state?.dlg !== top) {
    dialogStack.pop();
    const d = document.getElementById(top);
    if (d?.open) d.close();
  }
});

// ------------------------------------------------------------
// Firebase (carga diferida)
// ------------------------------------------------------------
async function getFirestoreApi() {
  if (fs) return fs;
  const [{ initializeApp }, mod] = await Promise.all([
    import(`${FB}/firebase-app.js`),
    import(`${FB}/firebase-firestore.js`)
  ]);
  firebaseApp ??= initializeApp(firebaseConfig);
  fs = { ...mod, db: mod.getFirestore(firebaseApp) };
  return fs;
}

async function getAuthApi() {
  if (authApi) return authApi;
  await getFirestoreApi();
  const mod = await import(`${FB}/firebase-auth.js`);
  const auth = mod.getAuth(firebaseApp);
  auth.languageCode = "es";
  authApi = { ...mod, auth };
  mod.onAuthStateChanged(auth, onAuthChange);
  try { await mod.getRedirectResult(auth); } catch (e) { console.warn(e); }
  return authApi;
}

// ------------------------------------------------------------
// Carga de datos (con caché local para abrir al instante y offline)
// ------------------------------------------------------------
function applyData(items, { fromCache = false } = {}) {
  state.all = items;
  state.loaded = true;
  populateLocalidades();
  populateObras();
  // Franjas sin nadie (por ejemplo, sábados) no se ofrecen en el filtro.
  $$("#f-horario option[value]:not([value=''])").forEach((o) => { o.hidden = !items.some((p) => p.activo && p.franjas?.[o.value]); });
  render();
  renderExplore();
  $("#offline-note").hidden = !fromCache || navigator.onLine;
}

/** Links a las páginas por profesión y zona (también ayudan a que Google las encuentre). */
/** Chips de temáticas u obras sociales (las de más profesionales) para "Explorá". */
function colLinks(tipo, titulo, hub, verTodas, max) {
  const items = colecciones(state.all).filter((c) => c.tipo === tipo && !c.zona).sort((a, b) => b.n - a.n);
  if (!items.length) return "";
  return `<div><h3>${titulo}</h3><ul class="lst-chips">${items.slice(0, max).map((c) =>
    `<li><a href="${c.path}">${esc(c.item.nombre)} <span>${c.n}</span></a></li>`).join("")}${items.length > max ? `<li><a href="${hub}">${verTodas} →</a></li>` : ""}</ul></div>`;
}

function renderExplore() {
  const combos = combinaciones(state.all);
  const box = $("#explorar");
  if (!box || !combos.length) return;
  const link = (c) => `<li><a href="${listadoPath(c.prof.slug, c.zona?.slug)}">${esc(c.zona ? c.zona.nombre : c.prof.plural)} <span>${c.n}</span></a></li>`;
  const profs = combos.filter((c) => !c.zona && c.prof.slug !== "salud-mental");
  const zonas = combos.filter((c) => c.zona && c.prof.slug === "salud-mental");
  $("#explore-body").innerHTML = `
    ${profs.length ? `<div><h3>Por profesión</h3><ul class="lst-chips">${profs.map(link).join("")}</ul></div>` : ""}
    ${zonas.length ? `<div><h3>Por zona</h3><ul class="lst-chips">${zonas.map(link).join("")}</ul></div>` : ""}
    ${colLinks("tema", "Por temática", "/temas", "Todas las temáticas", 10)}
    ${colLinks("obra", "Por obra social", "/obra-social", "Todas las obras sociales", 8)}
    ${colLinks("acceso", "Acceso y accesibilidad", "/recursos", "Ayuda gratuita", 4)}`;
  box.hidden = false;
}

async function loadProfesionales() {
  const cached = readJSON(LS.cache, null);
  if (cached?.items?.length) applyData(cached.items.map((r) => normalizeProfesional(r.id, r)), { fromCache: true });

  try {
    const { db, collection, getDocs } = await getFirestoreApi();
    const snap = await getDocs(collection(db, "profesionales"));
    const raw = snap.docs.map((d) => ({ id: d.id, ...plain(d.data()) }));
    writeJSON(LS.cache, { ts: Date.now(), items: raw });
    applyData(raw.map((r) => normalizeProfesional(r.id, r)));
  } catch (err) {
    console.error("[Ariadna] Error al leer profesionales:", err);
    if (!cached?.items?.length) renderLoadError(err);
    else $("#offline-note").hidden = false;
  }
  hideIntro();
}

/** Convierte Timestamps de Firestore a milisegundos para poder guardarlos en caché. */
function plain(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj)) out[k] = v && typeof v.toMillis === "function" ? v.toMillis() : v;
  return out;
}

function renderLoadError(err) {
  const grid = $("#grid");
  grid.setAttribute("aria-busy", "false");
  const permiso = String(err?.code || err?.message || "").includes("permission");
  grid.innerHTML = `<div class="empty">
    <h3>No pudimos cargar el directorio</h3>
    <p>${permiso ? "El servidor rechazó la lectura (reglas de seguridad de Firestore)." : "Revisá tu conexión a internet e intentá de nuevo."}</p>
    <button type="button" class="btn btn-primary" data-action="retry">Reintentar</button>
  </div>`;
  $("#results-count").textContent = "Directorio no disponible";
}

// ------------------------------------------------------------
// Render del listado
// ------------------------------------------------------------
function currentList() {
  return sortProfesionales(filterProfesionales(state.all, state.filters), state.sort, { seed: state.seed, here: state.here });
}

function render() {
  if (!state.loaded) return;
  const list = currentList();
  const total = state.all.filter((p) => p.activo).length;
  const hasFilters = Object.values(state.filters).some(Boolean);

  $("#results-count").textContent = hasFilters
    ? `${list.length} de ${total} profesionales`
    : `${total} ${total === 1 ? "profesional" : "profesionales"} en la red`;
  $("#btn-reset-filters").hidden = !hasFilters;
  $$("#filters select").forEach((s) => s.classList.toggle("is-set", !!s.value));
  const nSel = $$("#filters select").filter((s) => s.value).length;
  $("#filters-count").hidden = !nSel; $("#filters-count").textContent = nSel;
  $$(".quick-chips .chip").forEach((c) => {
    const on = c.dataset.extra ? state.filters.extra === c.dataset.extra : fold(state.filters.q).split(/\s+/).includes(fold(c.dataset.q));
    c.classList.toggle("is-on", on); c.setAttribute("aria-pressed", on);
  });

  const grid = $("#grid");
  grid.setAttribute("aria-busy", "false");

  if (!total) {
    grid.innerHTML = `<div class="empty"><h3>La red está empezando a tejerse</h3>
      <p>Todavía no hay fichas publicadas. Si sos profesional de la zona, ¡sé de las primeras personas en sumarte!</p>
      <button type="button" class="btn btn-primary" data-action="open-pro">Publicar mi ficha</button></div>`;
  } else if (!list.length) {
    grid.innerHTML = `<div class="empty"><h3>No encontramos coincidencias</h3>
      <p>Probá con menos palabras o quitá algún filtro. También podés buscar por obra social o localidad.</p>
      <button type="button" class="btn btn-outline" data-action="reset-filters">Limpiar filtros</button></div>`;
  } else {
    grid.innerHTML = list.map(cardHTML).join("");
  }
  // "¿No encontraste lo que buscabas?": con filtros o búsqueda puestos, y abierto si no hubo resultados.
  const nb = $("#nobusq");
  if (nb) { nb.hidden = !total || !hasFilters; if (total && !list.length && !nb.dataset.sent) nb.open = true; }
  if (state.view === "map") renderMapMarkers(list);
  syncUrl();
}

const URL_KEYS = { q: "q", cat: "cat", mod: "modalidad", pub: "para", fmt: "formato", loc: "localidad", obra: "obra", extra: "extra", hor: "horario" };

/** Refleja los filtros en la dirección para poder compartir una búsqueda (ej: ?cat=Psiquiatra). */
function syncUrl() {
  if (!state.urlReady || history.state?.dlg) return; // no tocar la URL al iniciar ni con una ficha abierta
  const params = new URLSearchParams();
  for (const [k, name] of Object.entries(URL_KEYS)) if (state.filters[k]) params.set(name, state.filters[k]);
  if (state.view === "map") params.set("vista", "mapa");
  const qs = params.toString();
  const url = location.pathname + (qs ? "?" + qs : "") + location.hash;
  if (url !== location.pathname + location.search + location.hash) history.replaceState(history.state, "", url);
}

function readUrlFilters() {
  const params = new URLSearchParams(location.search);
  for (const [k, name] of Object.entries(URL_KEYS)) {
    const v = params.get(name);
    if (!v) continue;
    state.filters[k] = v;
    if (k === "q") { $("#input-search").value = v; $("#btn-clear-search").hidden = false; }
    else { const sel = $(`#filters select[data-filter="${k}"]`); if (sel) sel.value = v; }
  }
}

/** Contador anónimo de visitas y contactos (una vez por ficha y por visita). Nunca frena la app. */
const counted = new Set();
async function bump(id, field) {
  const key = field + id;
  if (counted.has(key) || !findProf(id)) return;
  counted.add(key);
  try {
    const { db, doc, setDoc, increment } = await getFirestoreApi();
    await setDoc(doc(db, "stats", id), { [field]: increment(1) }, { merge: true });
  } catch { /* sin conexión o reglas viejas: se ignora */ }
}

function cardHTML(p, i) {
  const saved = state.saved.has(p.id);
  const mods = modalidadLabel(p.modalidades);
  const edades = edadesLabel(p.atencion);
  const wa = whatsappLink(p.whatsapp, { nombreProf: p.nombre, nombrePaciente: state.prefs.nombre, mensaje: state.prefs.mensaje });
  const km = state.sort === "near" && state.here ? nearestKm(state.here, p) : 1e9;
  const dist = km < 1e8 ? `<span class="distance">a ${km.toFixed(1).replace(".", ",")} km</span>` : "";
  const obras = p.obras.slice(0, 3).map((o) => `<span class="tag">${esc(o)}</span>`).join("") + (p.obras.length > 3 ? `<span class="tag">+${p.obras.length - 3}</span>` : "");
  return `<article class="card" style="animation-delay:${Math.min(i, 12) * 40}ms">
    <div class="card__head">
      ${avatarHTML(p)}
      <div>
        <span class="card__cat">${esc(p.categoriaLabel)}</span>
        ${p.verificado ? `<span class="badge badge--ok" title="Matrícula verificada por Ariadna"><svg class="i"><use href="#i-check"/></svg>Verificada</span>` : ""}
        ${p.aceptaNuevos ? "" : `<span class="badge badge--full" title="Por ahora no toma pacientes nuevos">Sin turnos por ahora</span>`}
        <h3 class="card__name"><a href="${esc(profilePath(p))}" data-open="${esc(p.id)}">${esc(p.nombre)}</a></h3>
        ${dist}
      </div>
    </div>
    <div class="card__meta">
      ${p.terapia ? `<div class="meta-line"><span><b>Enfoque:</b> ${esc(p.terapia)}</span></div>` : ""}
      ${edades.length ? `<div class="meta-line"><span><b>Atiende:</b> ${esc(edades.join(", "))}</span></div>` : ""}
      ${p.localidades.length ? `<div class="meta-line"><svg class="i" aria-hidden="true"><use href="#i-pin"/></svg><span>${esc(p.localidades.join(" · "))}</span></div>` : ""}
    </div>
    ${extrasCard(p)}
    <div class="tags">${mods.map((m) => `<span class="tag tag--mod">${m}</span>`).join("")}${obras}</div>
    <div class="card__actions">
      ${wa ? `<a class="btn btn-wa" href="${esc(wa)}" target="_blank" rel="noopener" data-wa="${esc(p.id)}"><svg class="i" aria-hidden="true"><use href="#i-whatsapp"/></svg>Escribir</a>`
           : `<button type="button" class="btn btn-outline" data-open="${esc(p.id)}" style="flex:1">Ver contacto</button>`}
      <button type="button" class="btn btn-icon" data-share="${esc(p.id)}" aria-label="Compartir ficha de ${esc(p.nombre)}"><svg class="i"><use href="#i-share"/></svg></button>
      <button type="button" class="btn btn-icon${saved ? " is-on" : ""}" data-save="${esc(p.id)}" aria-pressed="${saved}" aria-label="${saved ? "Quitar de guardados" : "Guardar"} a ${esc(p.nombre)}"><svg class="i"><use href="#i-heart${saved ? "-fill" : ""}"/></svg></button>
    </div>
  </article>`;
}

// ------------------------------------------------------------
// "¿No sabés qué escribir?": arma el primer mensaje de WhatsApp
// ------------------------------------------------------------
function armadorHTML(p) {
  const radios = (name, opts, checked) => opts.map(([v, label]) =>
    `<label class="armar__opt"><input type="radio" name="${name}" value="${esc(v)}"${v === checked ? " checked" : ""}><span>${esc(label)}</span></label>`).join("");
  const mods = [["", "Me da igual"], ...[["presencial", "Presencial"], ["online", "Online"], ["domicilio", "A domicilio"]].filter(([k]) => p.modalidades[k])];
  const obras = p.obras.filter((o) => !["Particular", "Reintegro"].includes(o));
  const pagos = [["", "Prefiero no decir"], ...(p.obras.includes("Particular") || !p.obras.length ? [["Particular", "Particular"]] : []),
    ...(p.obras.includes("Reintegro") || p.extras.factura ? [["Reintegro", "Con factura para reintegro"]] : []), ...obras.map((o) => [o, o])];
  return `<details class="armar" data-armar="${esc(p.id)}">
    <summary>¿No sabés qué escribir? Armá el mensaje</summary>
    <div class="armar__body">
      <fieldset><legend>¿Para quién es?</legend><div class="armar__opts">${radios("a-para", MSG_PARA, "yo")}</div></fieldset>
      <div class="field"><label for="a-motivo">Motivo, en pocas palabras <small>(opcional)</small></label>
        <input id="a-motivo" name="a-motivo" maxlength="120" placeholder="ansiedad, un duelo, dificultades en la escuela…">
        <small class="field__hint">No hace falta contar detalles: eso queda para la primera entrevista.</small></div>
      ${mods.length > 2 ? `<fieldset><legend>Modalidad</legend><div class="armar__opts">${radios("a-mod", mods, "")}</div></fieldset>` : ""}
      ${pagos.length > 1 ? `<div class="field"><label for="a-obra">Obra social o forma de pago</label>
        <select id="a-obra" name="a-obra">${pagos.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join("")}</select></div>` : ""}
      <fieldset><legend>Horario que te queda mejor</legend><div class="armar__opts">${radios("a-hor", MSG_HORARIO, "")}</div></fieldset>
      <div class="field"><label for="a-nombre">Tu nombre <small>(opcional)</small></label>
        <input id="a-nombre" name="a-nombre" maxlength="60" autocomplete="given-name" value="${esc(state.prefs.nombre || "")}"></div>
      <div class="field"><label for="a-texto">Así va a quedar (podés cambiarlo)</label>
        <textarea id="a-texto" rows="5" maxlength="600"></textarea></div>
      <p class="field__hint">Cuando esté listo, tocá <b>Escribir por WhatsApp</b>: el mensaje se abre en tu WhatsApp y lo mandás vos. Nada de esto se guarda.</p>
    </div>
  </details>`;
}

function actualizarArmador(box, { editado = false } = {}) {
  const p = findProf(box.dataset.armar); if (!p) return;
  const val = (n) => box.querySelector(`[name="${n}"]:checked`)?.value ?? box.querySelector(`[name="${n}"]`)?.value ?? "";
  const texto = box.querySelector("#a-texto");
  if (!editado) texto.value = armarMensaje({ nombreProf: p.nombre, nombrePaciente: val("a-nombre"), para: val("a-para"),
    motivo: val("a-motivo"), modalidad: val("a-mod"), obra: val("a-obra"), horario: val("a-hor") });
  const cta = $("#ficha-body .ficha__cta [data-wa]");
  if (cta) cta.href = whatsappTextLink(p.whatsapp, texto.value);
}
document.addEventListener("toggle", (e) => { if (e.target.matches?.("[data-armar]") && e.target.open) actualizarArmador(e.target); }, true);
document.addEventListener("input", (e) => {
  const box = e.target.closest?.("[data-armar]");
  if (box) actualizarArmador(box, { editado: e.target.id === "a-texto" });
});

function extrasCard(p) {
  const destacados = [p.extras.primeraSinCargo && "1ª consulta sin cargo", p.extras.valorSocial && "Valor social"].filter(Boolean);
  return destacados.length ? `<div class="tags">${destacados.map((t) => `<span class="tag tag--extra">${t}</span>`).join("")}</div>` : "";
}

// ------------------------------------------------------------
// Ficha
// ------------------------------------------------------------
function findProf(id) { return state.all.find((p) => p.id === id); }

function openFicha(id, { replace = false } = {}) {
  const p = findProf(id);
  if (!p) { toast("Esa ficha ya no está disponible.", { type: "error" }); return; }
  const isOwner = state.user && (state.user.uid === p.uid);
  const canEdit = isOwner || state.isAdmin;
  const wa = whatsappLink(p.whatsapp, { nombreProf: p.nombre, nombrePaciente: state.prefs.nombre, mensaje: state.prefs.mensaje });
  const mods = modalidadLabel(p.modalidades), edades = edadesLabel(p.atencion), formatos = formatosLabel(p.terapias);
  const saved = state.saved.has(p.id);
  const links = [
    p.instagram && ["instagram", "Instagram", p.instagram],
    p.web && ["globe", "Sitio web", p.web],
    p.linkedin && ["linkedin", "LinkedIn", p.linkedin],
    p.facebook && ["facebook", "Facebook", p.facebook],
    p.email && ["mail", "Email", `mailto:${p.email}`]
  ].filter(Boolean);
  const upd = p.updatedAt ? new Date(p.updatedAt).toLocaleDateString("es-AR", { month: "long", year: "numeric" }) : "";

  $("#ficha-body").innerHTML = `<div class="ficha">
    <div class="ficha__top">
      ${avatarHTML(p, "avatar--lg")}
      <div>
        <span class="card__cat">${esc(p.categoriaLabel)}</span>
        <h2 id="ficha-nombre">${esc(p.nombre)}</h2>
        <p class="ficha__mat">${p.matricula ? `Matrícula ${esc(p.matricula)}` : "Matrícula no informada"}
          ${p.verificado ? ` · <span class="badge badge--ok"><svg class="i"><use href="#i-check"/></svg>Verificada</span>` : ""}
          ${!p.activo ? ` · <span class="badge badge--muted">Pausada</span>` : ""}</p>
        ${p.aceptaNuevos ? `<p class="ficha__avail is-ok"><span aria-hidden="true">●</span> Tomando pacientes nuevos</p>` : `<p class="ficha__avail"><span aria-hidden="true">●</span> Sin turnos por ahora: podés escribir para consultar lista de espera o derivaciones.</p>`}
        ${confirmadoTexto(p) ? `<p class="ficha__confirm">${esc(confirmadoTexto(p))}</p>` : ""}
      </div>
    </div>

    ${p.sobreMi ? `<section><h3>Sobre mí</h3><div class="ficha__about">${richText(p.sobreMi)}</div></section>` : ""}

    <div class="ficha__grid">
      ${p.terapia ? `<div class="ficha__box"><h3>Enfoque</h3><p>${esc(p.terapia)}</p></div>` : ""}
      ${mods.length ? `<div class="ficha__box"><h3>Modalidad</h3><p>${mods.join(" · ")}</p></div>` : ""}
      ${edades.length ? `<div class="ficha__box"><h3>Edades</h3><p>${esc(edades.join(", "))}</p></div>` : ""}
      ${formatos.length ? `<div class="ficha__box"><h3>Formato</h3><p>${esc(formatos.join(", "))}</p></div>` : ""}
      ${p.precio ? `<div class="ficha__box"><h3>Valor de la sesión</h3><p class="ficha__price">${esc(p.precio)}</p></div>` : ""}
      ${p.horarios ? `<div class="ficha__box"><h3>Días y horarios</h3><p>${esc(p.horarios)}</p></div>` : ""}
    </div>

    ${EXTRAS.some(([k]) => p.extras[k]) ? `<ul class="ficha__extras">${EXTRAS.filter(([k]) => p.extras[k]).map(([, label]) =>
      `<li><svg class="i" aria-hidden="true"><use href="#i-check"/></svg>${esc(label)}</li>`).join("")}</ul>` : ""}

    ${p.sintomas ? `<section><h3>Temáticas</h3><div class="tags">${splitList(p.sintomas).map((s) => `<span class="tag">${esc(s)}</span>`).join("")}</div></section>` : ""}
    ${p.obras.length ? `<section><h3>Obras sociales / prepagas</h3><div class="tags">${p.obras.map((o) => `<span class="tag">${esc(o)}</span>`).join("")}</div></section>` : ""}

    ${p.lugares.length || p.googleMaps ? `<section><h3>${p.lugares.length > 1 ? "Dónde atiende" : "Dónde atiende"}</h3>
      <div class="lugares-ficha">${p.lugares.map((l, i) => lugarHTML(l, i, p.lugares.length)).join("")}</div>
      ${p.lugares.some((l) => l.coords) ? `<div id="ficha-map" class="map map--ficha" aria-label="Mapa de los lugares de atención"></div>` : ""}
      ${p.googleMaps ? `<p class="ficha__google"><a class="btn btn-outline btn-sm" href="${esc(p.googleMaps)}" target="_blank" rel="noopener nofollow"><svg class="i" aria-hidden="true"><use href="#i-google"/></svg>Ver ficha y reseñas en Google</a></p>` : ""}
    </section>` : ""}

    ${links.length ? `<section><h3>Más información</h3><div class="ficha__links">${links.map(([ic, label, href]) =>
      `<a href="${esc(href)}" target="_blank" rel="noopener nofollow"><svg class="i" aria-hidden="true"><use href="#i-${ic}"/></svg>${label}</a>`).join("")}</div></section>` : ""}

    <div class="ficha__foot">
      <span>${upd ? `Actualizada en ${upd}` : ""}</span>
      <button type="button" data-report="${esc(p.id)}"><svg class="i" aria-hidden="true"><use href="#i-flag"/></svg>Reportar</button>
    </div>

    ${canEdit ? `<div class="card__owner">
      <button type="button" class="btn btn-outline btn-sm" data-edit="${esc(p.id)}">Editar</button>
      <button type="button" class="btn btn-outline btn-sm" data-toggle-activo="${esc(p.id)}">${p.activo ? "Pausar" : "Reactivar"}</button>
      ${state.isAdmin ? `<button type="button" class="btn btn-outline btn-sm" data-verify="${esc(p.id)}">${p.verificado ? "Quitar verificación" : "Verificar matrícula"}</button>` : ""}
      <button type="button" class="btn btn-danger btn-sm" data-delete="${esc(p.id)}">Eliminar</button>
    </div>` : ""}

    ${wa ? armadorHTML(p) : ""}

    <div class="ficha__cta">
      ${wa ? `<a class="btn btn-wa btn-lg" href="${esc(wa)}" target="_blank" rel="noopener" data-wa="${esc(p.id)}"><svg class="i" aria-hidden="true"><use href="#i-whatsapp"/></svg>Escribir por WhatsApp</a>`
           : `<p class="note note--warn" style="flex:1;margin:0">Esta ficha no tiene un WhatsApp válido.</p>`}
      ${p.whatsapp ? `<a class="btn btn-icon" href="tel:+${esc(p.whatsapp)}" data-call="${esc(p.id)}" aria-label="Llamar al ${esc(formatWhatsApp(p.whatsapp))}" title="Llamar"><svg class="i"><use href="#i-phone"/></svg></a>` : ""}
      <button type="button" class="btn btn-icon" data-share="${esc(p.id)}" aria-label="Compartir"><svg class="i"><use href="#i-share"/></svg></button>
      <button type="button" class="btn btn-icon${saved ? " is-on" : ""}" data-save="${esc(p.id)}" aria-pressed="${saved}" aria-label="${saved ? "Quitar de guardados" : "Guardar"}"><svg class="i"><use href="#i-heart${saved ? "-fill" : ""}"/></svg></button>
    </div>
  </div>`;

  document.title = `${p.nombre} · ${p.categoriaLabel} · Red Ariadna`;
  setStructuredData(p);
  fichaMap(p);
  if (!canEdit) bump(p.id, "vistas");
  const dlg = $("#dlg-ficha");
  const url = `${location.pathname}?id=${encodeURIComponent(p.id)}`;
  if (dlg.open) { history.replaceState({ dlg: dlg.id }, "", url); $("#ficha-body").scrollTop = 0; }
  else if (replace) { history.replaceState({}, "", location.pathname); openDialog(dlg, url); }
  else openDialog(dlg, url);
}

function lugarHTML(l, i, total) {
  const q = l.coords ? `${l.coords.lat},${l.coords.lng}` : encodeURIComponent([l.nombre, l.direccion, l.localidad, "Córdoba, Argentina"].filter(Boolean).join(", "));
  const canNav = l.coords || l.direccion;
  return `<div class="lugar-ficha">
    <div class="lugar-ficha__txt">
      ${total > 1 ? `<span class="lugar__num" aria-hidden="true">${i + 1}</span>` : `<svg class="i" aria-hidden="true"><use href="#i-pin"/></svg>`}
      <div>
        ${l.nombre ? `<strong>${esc(l.nombre)}</strong>` : ""}
        ${l.direccion ? `<span>${esc(l.direccion)}</span>` : ""}
        ${l.localidad ? `<small>${esc(l.localidad)}</small>` : ""}
      </div>
    </div>
    ${canNav ? `<div class="lugar-ficha__nav">
      <a class="btn btn-outline btn-sm" href="https://www.google.com/maps/dir/?api=1&destination=${q}" target="_blank" rel="noopener">Cómo llegar</a>
      ${l.coords ? `<a class="btn btn-ghost btn-sm" href="https://waze.com/ul?ll=${l.coords.lat},${l.coords.lng}&navigate=yes" target="_blank" rel="noopener">Waze</a>` : ""}
    </div>` : ""}
  </div>`;
}

let fichaMapInst = null;
async function fichaMap(p) {
  fichaMapInst?.remove(); fichaMapInst = null;
  const el = $("#ficha-map"); if (!el) return;
  try {
    const L = await loadLeaflet();
    if (!el.isConnected) return;
    fichaMapInst = createMap(L, el, { zoom: 14 });
    const pts = p.lugares.filter((l) => l.coords).map((l) => [l.coords.lat, l.coords.lng]);
    p.lugares.forEach((l) => { if (l.coords) L.marker([l.coords.lat, l.coords.lng], { icon: terracottaIcon(L), title: l.nombre || l.direccion }).addTo(fichaMapInst); });
    if (pts.length > 1) fichaMapInst.fitBounds(pts, { padding: [30, 30], maxZoom: 15 }); else fichaMapInst.setView(pts[0], 15);
    setTimeout(() => fichaMapInst?.invalidateSize(), 200);
  } catch { el.remove(); }
}

/** Datos estructurados (schema.org) para buscadores. */
function setStructuredData(p) {
  $("#ld-prof")?.remove();
  const ld = {
    "@context": "https://schema.org", "@type": "Person", name: p.nombre, jobTitle: p.categoriaLabel,
    url: location.origin + profilePath(p),
    knowsAbout: splitList(p.sintomas), description: plainText(p.sobreMi).slice(0, 300) || undefined,
    address: p.localidad ? { "@type": "PostalAddress", addressLocality: p.localidad, addressRegion: "Córdoba", addressCountry: "AR" } : undefined
  };
  const el = document.createElement("script");
  el.type = "application/ld+json"; el.id = "ld-prof"; el.textContent = JSON.stringify(ld);
  document.head.appendChild(el);
}

// ------------------------------------------------------------
// Guardados (locales, sin cuenta)
// ------------------------------------------------------------
function toggleSaved(id) {
  const p = findProf(id);
  if (state.saved.has(id)) { state.saved.delete(id); toast("Quitado de guardados"); }
  else { state.saved.add(id); toast(`Guardaste a ${p?.nombre ?? "este perfil"}`); }
  writeJSON(LS.saved, [...state.saved]);
  updateSavedCount();
  $$(`[data-save="${CSS.escape(id)}"]`).forEach((b) => {
    const on = state.saved.has(id);
    b.classList.toggle("is-on", on);
    b.setAttribute("aria-pressed", String(on));
    b.querySelector("use")?.setAttribute("href", on ? "#i-heart-fill" : "#i-heart");
  });
  if ($("#dlg-guardados").open) renderSaved();
}

function updateSavedCount() {
  const n = state.saved.size, pill = $("#guardados-count");
  pill.hidden = !n; pill.textContent = n;
}

function renderSaved() {
  const cont = $("#lista-guardados");
  const items = [...state.saved].map(findProf).filter(Boolean);
  if (!items.length) {
    cont.innerHTML = `<p class="field__hint">Todavía no guardaste a nadie. Tocá el corazón en una ficha para tenerla a mano y compararla después.</p>`;
  } else {
    cont.innerHTML = items.map((p) => {
      const wa = whatsappLink(p.whatsapp, { nombreProf: p.nombre, nombrePaciente: state.prefs.nombre, mensaje: state.prefs.mensaje });
      return `<div class="saved-item">
        ${avatarHTML(p)}
        <div class="saved-item__info"><strong>${esc(p.nombre)}</strong><span>${esc(p.categoriaLabel)}</span></div>
        <div class="saved-item__actions">
          <button type="button" class="btn btn-outline btn-sm" data-open="${esc(p.id)}">Ver</button>
          ${wa ? `<a class="btn btn-wa btn-sm" href="${esc(wa)}" target="_blank" rel="noopener" aria-label="WhatsApp a ${esc(p.nombre)}"><svg class="i"><use href="#i-whatsapp"/></svg></a>` : ""}
          <button type="button" class="btn btn-icon btn-sm is-on" data-save="${esc(p.id)}" aria-label="Quitar a ${esc(p.nombre)}"><svg class="i"><use href="#i-heart-fill"/></svg></button>
        </div></div>`;
    }).join("");
  }
  $("#pref-nombre").value = state.prefs.nombre || "";
  $("#pref-msg").value = state.prefs.mensaje || "";
}

$("#form-prefs").addEventListener("submit", (e) => {
  e.preventDefault();
  state.prefs = { nombre: $("#pref-nombre").value.trim(), mensaje: $("#pref-msg").value.trim() };
  writeJSON(LS.prefs, state.prefs);
  toast("Preferencias guardadas en este dispositivo");
  render(); renderSaved();
});

// ------------------------------------------------------------
// Compartir
// ------------------------------------------------------------
function shareProf(id) {
  const p = findProf(id); if (!p) return;
  const isOwner = !!state.user && state.user.uid === p.uid;
  $("#share-title").textContent = isOwner ? "Compartí tu perfil" : "Compartir perfil";
  renderShare($("#share-body"), p, { isOwner, toast });
  openDialog($("#dlg-share"));
}

// ------------------------------------------------------------
// Vista de mapa
// ------------------------------------------------------------
let bigMap = null, markersLayer = null, meMarker = null;

async function setView(view) {
  state.view = view;
  $$(".segmented__btn").forEach((b) => { const on = b.dataset.view === view; b.classList.toggle("is-active", on); b.setAttribute("aria-pressed", on); });
  $("#grid").hidden = view !== "list";
  $("#map-view").hidden = view !== "map";
  if (view === "map") {
    try {
      const L = await loadLeaflet();
      if (!bigMap) {
        bigMap = createMap(L, $("#map"));
        markersLayer = L.layerGroup().addTo(bigMap);
        bigMap.on("popupopen", (e) => {
          e.popup.getElement()?.querySelector("[data-open]")?.addEventListener("click", (ev) => openFicha(ev.currentTarget.dataset.open));
        });
      }
      setTimeout(() => bigMap.invalidateSize(), 50);
      renderMapMarkers(currentList());
    } catch { toast("No se pudo cargar el mapa. Revisá tu conexión.", { type: "error" }); }
  }
}

function renderMapMarkers(list) {
  if (!bigMap || !window.L) return;
  const L = window.L, icon = terracottaIcon(L);
  markersLayer.clearLayers();
  const pts = [];
  list.forEach((p) => p.lugares.filter((l) => l.coords).forEach((l) => {
    pts.push([l.coords.lat, l.coords.lng]);
    L.marker([l.coords.lat, l.coords.lng], { icon, title: p.nombre, alt: p.nombre })
      .bindPopup(`<div class="map-pop"><span>${esc(p.categoriaLabel)}</span><strong>${esc(p.nombre)}</strong>${l.nombre || l.localidad ? `<small>${esc([l.nombre, l.localidad].filter(Boolean).join(" · "))}</small>` : ""}<button type="button" class="btn btn-primary btn-sm" data-open="${esc(p.id)}">Ver ficha</button></div>`)
      .addTo(markersLayer);
  }));
  if (state.here) pts.push([state.here.lat, state.here.lng]);
  if (pts.length > 1) bigMap.fitBounds(pts, { padding: [40, 40], maxZoom: 14 });
  else if (pts.length === 1) bigMap.setView(pts[0], 14);
  else bigMap.setView(MAP_CENTER, 11);
}

function locateMe() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) { toast("Tu navegador no permite ubicarte.", { type: "error" }); return resolve(null); }
    toast("Buscando tu ubicación…", { timeout: 2500 });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        state.here = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        if (bigMap && window.L) {
          meMarker?.remove();
          meMarker = window.L.marker([state.here.lat, state.here.lng], { icon: window.L.divIcon({ className: "", html: '<div class="pin-me"></div>', iconSize: [18, 18] }), title: "Tu ubicación" }).addTo(bigMap);
        }
        resolve(state.here);
      },
      () => { toast("No pudimos acceder a tu ubicación. Podés filtrar por localidad.", { type: "error" }); resolve(null); },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  });
}

// ------------------------------------------------------------
// Filtros
// ------------------------------------------------------------
function populateCategorias() {
  const f = $("#f-categoria"), c = $("#categoria");
  CATEGORIAS.forEach((cat) => {
    f.insertAdjacentHTML("beforeend", `<option value="${esc(cat.value)}">${esc(cat.label)}</option>`);
    c.insertAdjacentHTML("beforeend", `<option value="${esc(cat.value)}">${esc(cat.short)}</option>`);
  });
  $("#dl-localidades").innerHTML = LOCALIDADES.map((l) => `<option value="${esc(l)}">`).join("");
  $("#f-extra").insertAdjacentHTML("beforeend", `<option value="turnos">Toma pacientes nuevos</option>` + EXTRAS.map(([k, label]) => `<option value="${k}">${esc(label)}</option>`).join(""));
  $("#f-horario").insertAdjacentHTML("beforeend", FRANJAS.map(([k, label]) => `<option value="${k}">${esc(label)}</option>`).join(""));
  $("#g-franjas").innerHTML = FRANJAS.map(([k, label]) => `<label class="check"><input type="checkbox" name="hor" value="${k}"> ${esc(label)}</label>`).join("");
  $("#g-extras").innerHTML = EXTRAS.map(([k, label]) => `<label class="check"><input type="checkbox" name="ext" value="${k}"> ${esc(label)}</label>`).join("");
}

function populateLocalidades() {
  const sel = $("#f-localidad"), current = state.filters.loc;
  const counts = new Map();
  state.all.filter((p) => p.activo).forEach((p) => p.localidades.forEach((l) => counts.set(l, (counts.get(l) || 0) + 1)));
  const locs = [...counts.keys()].sort((a, b) => a.localeCompare(b, "es"));
  sel.innerHTML = `<option value="">Todo el valle</option>` + locs.map((l) => `<option value="${esc(l)}">${esc(l)} (${counts.get(l)})</option>`).join("");
  sel.value = locs.includes(current) ? current : "";
  if (current && !locs.includes(current)) state.filters.loc = "";
  sel.disabled = !locs.length;
}

function populateObras() {
  const sel = $("#f-obra"), current = state.filters.obra;
  const counts = new Map();
  state.all.filter((p) => p.activo).forEach((p) => p.obras.forEach((o) => counts.set(o, (counts.get(o) || 0) + 1)));
  const top = ["Particular", "Reintegro"];
  const list = [...counts.keys()].sort((a, b) => (top.indexOf(b) - top.indexOf(a)) || a.localeCompare(b, "es"));
  sel.innerHTML = `<option value="">Todas</option>` + list.map((o) => `<option value="${esc(o)}">${esc(o)} (${counts.get(o)})</option>`).join("");
  sel.value = list.includes(current) ? current : "";
  if (current && !list.includes(current)) state.filters.obra = "";
  sel.disabled = !list.length;
}

const onSearch = debounce(() => { state.filters.q = $("#input-search").value; render(); }, 150);
$("#input-search").addEventListener("input", () => { $("#btn-clear-search").hidden = !$("#input-search").value; onSearch(); });
$("#search-form").addEventListener("submit", (e) => { e.preventDefault(); $("#input-search").blur(); $("#resultados").scrollIntoView({ behavior: "smooth" }); });
$("#btn-clear-search").addEventListener("click", () => { $("#input-search").value = ""; $("#btn-clear-search").hidden = true; state.filters.q = ""; render(); $("#input-search").focus(); });
$$("#filters select").forEach((s) => s.addEventListener("change", () => { state.filters[s.dataset.filter] = s.value; render(); }));
$$(".quick-chips .chip").forEach((c) => c.addEventListener("click", () => {
  if (c.dataset.extra) {   // atajo a "Más opciones" (emite factura, valor social)
    state.filters.extra = state.filters.extra === c.dataset.extra ? "" : c.dataset.extra;
    $("#f-extra").value = state.filters.extra; render(); return;
  }
  const input = $("#input-search");
  const words = input.value.split(/\s+/).filter(Boolean);
  const idx = words.findIndex((w) => fold(w) === fold(c.dataset.q));
  if (idx >= 0) words.splice(idx, 1); else words.push(c.dataset.q);
  input.value = words.join(" ");
  $("#btn-clear-search").hidden = !input.value;
  state.filters.q = input.value; render();
}));
$("#sort").addEventListener("change", async (e) => {
  if (e.target.value === "near" && !state.here) {
    const here = await locateMe();
    if (!here) { e.target.value = state.sort; return; }
  }
  state.sort = e.target.value; render();
});
$$(".segmented__btn").forEach((b) => b.addEventListener("click", () => setView(b.dataset.view)));

function resetFilters() {
  state.filters = { q: "", cat: "", mod: "", pub: "", fmt: "", loc: "", obra: "", extra: "", hor: "" };
  $("#input-search").value = ""; $("#btn-clear-search").hidden = true;
  $$("#filters select").forEach((s) => (s.value = ""));
  render();
}
$("#btn-reset-filters").addEventListener("click", resetFilters);
$("#btn-toggle-filters").addEventListener("click", (e) => {
  const open = $("#search-form").classList.toggle("is-open");
  e.currentTarget.setAttribute("aria-expanded", String(open));
});

// ------------------------------------------------------------
// Delegación de eventos (tarjetas, ficha, guardados, panel)
// ------------------------------------------------------------
document.addEventListener("click", (e) => {
  const contacto = e.target.closest("[data-wa],[data-call]");
  if (contacto) bump(contacto.dataset.wa || contacto.dataset.call, "contactos");
  const guia = e.target.closest("[data-cat]");
  if (guia) {
    resetFilters();
    state.filters.cat = guia.dataset.cat; $("#f-categoria").value = guia.dataset.cat;
    render(); $("#resultados").scrollIntoView({ behavior: "smooth" });
    return;
  }
  const t = e.target.closest("[data-open],[data-save],[data-share],[data-edit],[data-delete],[data-verify],[data-toggle-activo],[data-toggle-nuevos],[data-uptodate],[data-report],[data-action],[data-new]");
  if (!t) return;
  const d = t.dataset;
  if (d.open !== undefined) {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return; // abrir en pestaña nueva
    e.preventDefault();
    ["dlg-guardados", "dlg-panel"].forEach((id) => closeDialog(document.getElementById(id)));
    setTimeout(() => openFicha(d.open), 0);
  } else if (d.save !== undefined) toggleSaved(d.save);
  else if (d.share !== undefined) shareProf(d.share);
  else if (d.edit !== undefined) openForm(d.edit);
  else if (d.delete !== undefined) deleteProf(d.delete);
  else if (d.verify !== undefined) updateFlag(d.verify, "verificado");
  else if (d.toggleActivo !== undefined) updateFlag(d.toggleActivo, "activo");
  else if (d.toggleNuevos !== undefined) updateFlag(d.toggleNuevos, "aceptaNuevos");
  else if (d.uptodate !== undefined) confirmUpToDate(d.uptodate, d.nuevos === undefined ? null : d.nuevos === "1");
  else if (d.report !== undefined) { $("#report-id").value = d.report; $("#form-report").reset(); $("#report-id").value = d.report; openDialog($("#dlg-report")); }
  else if (d.new !== undefined) openForm(null);
  else if (d.action === "retry") { $("#grid").innerHTML = '<div class="card card--skeleton"></div>'; loadProfesionales(); }
  else if (d.action === "reset-filters") resetFilters();
  else if (d.action === "open-pro") openPanel();
  else if (d.action === "open-saved") openSaved();
  else if (d.action === "focus-search") { $("#input-search").focus({ preventScroll: true }); window.scrollTo({ top: 0, behavior: "smooth" }); }
  else if (d.action === "toggle-map") { $("#resultados").scrollIntoView({ behavior: "smooth" }); setView(state.view === "map" ? "list" : "map"); }
  else if (d.action === "login") login();
  else if (d.action === "logout") logout();
  else if (d.action === "dismiss-report") dismissReport(d.reportId);
  else if (d.action === "dismiss-busqueda") dismissBusqueda(d.reportId);
});

function openSaved() { renderSaved(); openDialog($("#dlg-guardados")); }
$("#btn-guardados").addEventListener("click", openSaved);
$("#btn-profesional").addEventListener("click", openPanel);

// ------------------------------------------------------------
// "No encontré lo que buscaba" (anónimo: lo ve la administración)
// ------------------------------------------------------------
function resumenFiltros() {
  const f = state.filters, out = [];
  for (const [k, name] of Object.entries(URL_KEYS)) if (f[k]) out.push(`${name}: ${f[k]}`);
  return out.join(" · ").slice(0, 300);
}
$("#form-nobusq")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = e.submitter; if (btn) btn.disabled = true;
  const texto = $("#nobusq-texto").value.replace(/\s+/g, " ").trim().slice(0, 300);
  if (!texto) { if (btn) btn.disabled = false; return; }
  const filtros = resumenFiltros();
  try {
    const { db, collection, addDoc, serverTimestamp } = await getFirestoreApi();
    await addDoc(collection(db, "busquedas"), { texto, filtros, resultados: currentList().length, createdAt: serverTimestamp() });
    notifyAdmin({ tipo: "busqueda", texto, filtros });
    $("#form-nobusq").hidden = true; $("#nobusq-ok").hidden = false; $("#nobusq").dataset.sent = "1";
  } catch (err) {
    console.error(err);
    toast("No se pudo enviar. Intentá más tarde.", { type: "error" });
  } finally { if (btn) btn.disabled = false; }
});

// ------------------------------------------------------------
// Reportes
// ------------------------------------------------------------
/** Avisa a la administración (Telegram, si está configurado en Vercel). Nunca bloquea ni falla en voz alta. */
function notifyAdmin(payload) {
  try { fetch("/api/notify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), keepalive: true }).catch(() => {}); } catch { /* sin red */ }
}
$("#form-report").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = e.submitter; if (btn) btn.disabled = true;
  try {
    const { db, collection, addDoc, serverTimestamp } = await getFirestoreApi();
    const rep = { profId: $("#report-id").value, motivo: $("#report-motivo").value, detalle: $("#report-detalle").value.trim().slice(0, 500) };
    await addDoc(collection(db, "reportes"), { ...rep, createdAt: serverTimestamp() });
    notifyAdmin({ tipo: "reporte", id: rep.profId, motivo: rep.motivo, detalle: rep.detalle });
    closeDialog($("#dlg-report"));
    toast("Gracias. Vamos a revisar la ficha.");
  } catch (err) {
    console.error(err);
    toast("No se pudo enviar el reporte. Intentá más tarde.", { type: "error" });
  } finally { if (btn) btn.disabled = false; }
});

// ------------------------------------------------------------
// Profesionales: sesión y panel
// ------------------------------------------------------------
// Recordamos en el dispositivo si hay una sesión abierta, para no descargar
// Firebase Auth (unos 175 KB y los marcos de Google) a cada visitante.
const AUTH_FLAG = "ariadna:sesion";
const setAuthFlag = (v) => { try { localStorage.setItem(AUTH_FLAG, v); } catch {} };

async function onAuthChange(user) {
  state.user = user;
  setAuthFlag(user ? "1" : "0");
  state.isAdmin = false;
  if (user) {
    try {
      const { db, doc, getDoc } = await getFirestoreApi();
      state.isAdmin = (await getDoc(doc(db, "admins", user.uid))).exists();
    } catch { state.isAdmin = false; }
  }
  $("#btn-profesional-label").textContent = user ? (state.isAdmin ? "Admin" : "Mi espacio") : "Soy profesional";
  if ($("#dlg-panel").open) renderPanel();
  if ($("#dlg-ficha").open) { const id = new URLSearchParams(location.search).get("id"); if (id) openFicha(id); }
}

async function login() {
  const btn = $("#btn-google"); if (btn) { btn.disabled = true; btn.textContent = "Conectando…"; }
  try {
    const { auth, GoogleAuthProvider, signInWithPopup, signInWithRedirect } = await getAuthApi();
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    try { await signInWithPopup(auth, provider); }
    catch (err) {
      if (["auth/popup-blocked", "auth/operation-not-supported-in-this-environment"].includes(err.code)) { setAuthFlag("1"); await signInWithRedirect(auth, provider); }
      else if (err.code !== "auth/popup-closed-by-user" && err.code !== "auth/cancelled-popup-request") throw err;
    }
  } catch (err) {
    console.error(err);
    toast("No se pudo iniciar sesión. Probá de nuevo.", { type: "error" });
  } finally { if (btn) { btn.disabled = false; btn.textContent = "Ingresar con Google"; } }
}

async function logout() {
  const { auth, signOut } = await getAuthApi();
  await signOut(auth);
  closeDialog($("#dlg-panel"));
  toast("Sesión cerrada");
}

/** ¿Hay (o puede haber) una sesión guardada en este dispositivo? */
async function haySesionGuardada() {
  let flag = null;
  try { flag = localStorage.getItem(AUTH_FLAG); } catch {}
  if (flag) return flag === "1";
  // Visitas anteriores a este cambio: si Firebase guardó algo, se revisa una vez.
  try { return (await indexedDB.databases()).some((d) => d.name === "firebaseLocalStorageDb"); }
  catch { return false; }
}

async function openPanel() {
  renderPanel();
  openDialog($("#dlg-panel"));
  if (!authApi) { await getAuthApi(); renderPanel(); }
}

function renderPanel() {
  const body = $("#panel-body");
  const u = state.user;
  if (!authApi) { body.innerHTML = `<p>Cargando…</p>`; return; }
  if (!u) {
    body.innerHTML = `<div class="stack">
      <p>Publicá gratis tu ficha en la Red de Salud Mental de Paravachasca. Las personas te van a contactar directo por WhatsApp.</p>
      <ul class="stack" style="padding-left:1.2rem;gap:.35rem">
        <li>Ingresás con tu cuenta de Google (no guardamos contraseñas).</li>
        <li>Editás o pausás tu ficha cuando quieras.</li>
        <li>Tu matrícula puede ser verificada por la administración de la red.</li>
      </ul>
      <button type="button" id="btn-google" class="btn btn-primary btn-lg" data-action="login">Ingresar con Google</button>
      <p class="field__hint">Si buscás profesional, no necesitás cuenta: usá el buscador y guardá tus favoritos con el corazón.</p>
    </div>`;
    return;
  }
  const mine = state.all.filter((p) => p.uid === u.uid);
  const pend = state.all.filter((p) => !p.verificado);
  body.innerHTML = `<div class="panel-user">
      ${u.photoURL ? `<img src="${esc(u.photoURL)}" alt="" referrerpolicy="no-referrer">` : `<div class="avatar" style="background:${avatarColor(u.uid)}">${esc(initials(u.displayName || u.email))}</div>`}
      <div><strong>${esc(u.displayName || "Profesional")}</strong><br><small class="field__hint">${esc(u.email || "")}${state.isAdmin ? " · Administración" : ""}</small></div>
    </div>
    <h3 style="font-family:'DM Sans';font-size:1rem">Mis fichas</h3>
    <div class="panel-list">${mine.length ? mine.map((p) => {
        const c = completitud(p);
        return `<div class="panel-item">
        <div class="panel-item__top">
          <div><strong>${esc(p.nombre)}</strong><br><small class="field__hint">${esc(p.categoriaLabel)} · ${p.activo ? "Visible" : "Pausada"}${p.aceptaNuevos ? " · Con turnos" : " · Sin turnos"}${p.verificado ? " · Verificada" : ""}</small></div>
          <div class="panel-actions">
            <button type="button" class="btn btn-outline btn-sm" data-open="${esc(p.id)}">Ver</button>
            <button type="button" class="btn btn-primary btn-sm" data-edit="${esc(p.id)}">Editar</button>
            <button type="button" class="btn btn-outline btn-sm" data-toggle-activo="${esc(p.id)}">${p.activo ? "Pausar" : "Reactivar"}</button>
            <button type="button" class="btn btn-outline btn-sm" data-toggle-nuevos="${esc(p.id)}">${p.aceptaNuevos ? "Marcar sin turnos" : "Marcar con turnos"}</button>
            <button type="button" class="btn btn-outline btn-sm" data-share="${esc(p.id)}"><svg class="i" aria-hidden="true"><use href="#i-qr"/></svg>Compartir y QR</button>
          </div>
        </div>
        <p class="panel-link"><span>Tu página:</span> <a href="${esc(profilePath(p))}" target="_blank" rel="noopener">${esc(location.host + profilePath(p))}</a></p>
        <div class="stats" id="stats-${esc(p.id)}"><span><b>–</b> visitas a la ficha</span><span><b>–</b> contactos (WhatsApp o llamada)</span></div>
        <div class="meter" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${c.pct}" aria-label="Ficha completa al ${c.pct}%">
          <div class="meter__bar"><span style="width:${c.pct}%"></span></div><small>Ficha completa al <b>${c.pct}%</b></small>
        </div>
        ${diasSinConfirmar(p) >= 60 ? `<div class="stale" role="status"><p><b>¿Seguís tomando pacientes nuevos?</b> Hace ${staleMonths(p) >= 2 ? staleMonths(p) + " meses" : "más de dos meses"} que no confirmás tu ficha. Contanos con un toque: tu ficha muestra la fecha de la última confirmación y así las personas saben que los datos están al día.</p>
          <div class="panel-actions"><button type="button" class="btn btn-primary btn-sm" data-uptodate="${esc(p.id)}" data-nuevos="1">Sí, sigo tomando</button><button type="button" class="btn btn-outline btn-sm" data-uptodate="${esc(p.id)}" data-nuevos="0">Por ahora no</button><button type="button" class="btn btn-ghost btn-sm" data-edit="${esc(p.id)}">Revisar y editar</button></div></div>` : ""}
        ${c.tips.length ? `<details class="tips"><summary>Cómo mejorarla (${c.tips.length})</summary><ul>${c.tips.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></details>` : ""}
      </div>`; }).join("") : `<p class="field__hint">Todavía no publicaste tu ficha.</p>`}</div>
    ${mine.length ? `<div class="invite-box"><p><b>Invitá a tus colegas.</b> Mientras más profesionales haya en la red, más personas la usan y te encuentran.</p>
      <a class="btn btn-outline btn-sm" href="/sumate?de=${encodeURIComponent(mine[0].nombre)}#kit" target="_blank" rel="noopener">Kit de difusión: mensajes y flyers</a></div>` : ""}
    ${mine.length ? `<details class="tips google-guide"><summary><svg class="i" aria-hidden="true"><use href="#i-google"/></svg> Cómo aparecer en Google</summary>
      <ol>
        <li><b>Tu página en Ariadna ya es pública</b> y Google la encuentra sola (puede tardar unos días). Aparece al buscar tu nombre, tu profesión o tu localidad.</li>
        <li><b>Creá o reclamá tu Perfil de Empresa en Google</b> (gratis) en <a href="https://www.google.com/business/" target="_blank" rel="noopener">google.com/business</a>: así salís en Google Maps con tu consultorio, horarios y reseñas.</li>
        <li>En ese perfil, poné como <b>sitio web</b> tu link de Ariadna.</li>
        <li>Pegá el link de tu ficha de Google Maps en tu ficha de Ariadna (sección “Dónde atendés”): mostramos “Ver reseñas en Google”.</li>
        <li>Compartí tu link o tu QR en Instagram, WhatsApp y en el consultorio: cuantas más visitas, mejor posicionamiento.</li>
      </ol>
    </details>` : ""}
    <div class="panel-actions">
      <button type="button" class="btn btn-primary" data-new>${mine.length ? "Crear otra ficha" : "Crear mi ficha"}</button>
      <button type="button" class="btn btn-ghost" data-action="logout">Cerrar sesión</button>
    </div>
    ${state.isAdmin ? `<section class="admin">
      <h3>Administración</h3>
      <p class="field__hint">Podés editar, pausar, verificar o eliminar cualquier ficha desde “Ver”.</p>
      <h4>Reportes recibidos</h4>
      <div id="admin-reportes" class="panel-list"><p class="field__hint">Cargando…</p></div>
      <h4>Búsquedas sin resultado</h4>
      <div id="admin-busquedas" class="panel-list"><p class="field__hint">Cargando…</p></div>
      ${adminRecordatorios()}
      <h4>Fichas sin verificar (${pend.length})</h4>
      <div class="panel-list">${pend.length ? pend.map((p) => `<div class="panel-item"><div class="panel-item__top">
        <div><strong>${esc(p.nombre)}</strong><br><small class="field__hint">${esc(p.categoriaLabel)} · Matrícula ${esc(p.matricula || "—")}${p.activo ? "" : " · Pausada"}</small></div>
        <div class="panel-actions"><button type="button" class="btn btn-outline btn-sm" data-open="${esc(p.id)}">Ver</button>
        <button type="button" class="btn btn-primary btn-sm" data-verify="${esc(p.id)}">Verificar</button></div></div></div>`).join("") : `<p class="field__hint">Todas las fichas están verificadas.</p>`}</div>
    </section>` : ""}`;
  loadPanelStats(mine);
  if (state.isAdmin) { loadReportes(); loadBusquedas(); }
}

/** Fichas sin confirmar hace 60 días o más, con un WhatsApp listo para preguntar si siguen tomando pacientes. */
function adminRecordatorios() {
  const viejas = state.all.filter((p) => p.activo && diasSinConfirmar(p) >= 60).sort((a, b) => a.updatedAt - b.updatedAt);
  const msg = (p) => `Hola ${primerNombre(p.nombre)}, te escribo de Red Ariadna. ¿Seguís tomando pacientes nuevos? Hace un tiempo que tu ficha no se actualiza: podés confirmarla con un toque entrando con tu cuenta en ${location.host} (botón “Soy profesional”). ¡Gracias!`;
  return `<h4>Recordar disponibilidad (${viejas.length})</h4>
    <p class="field__hint">Fichas visibles que no se confirman hace 60 días o más.</p>
    <div class="panel-list">${viejas.length ? viejas.map((p) => `<div class="panel-item"><div class="panel-item__top">
      <div><strong>${esc(p.nombre)}</strong><br><small class="field__hint">Hace ${diasSinConfirmar(p)} días${p.aceptaNuevos ? " · Con turnos" : " · Sin turnos"}</small></div>
      <div class="panel-actions"><a class="btn btn-wa btn-sm" href="${esc(whatsappTextLink(p.whatsapp, msg(p)))}" target="_blank" rel="noopener">Preguntar por WhatsApp</a></div></div></div>`).join("")
      : `<p class="field__hint">Todas las fichas están confirmadas en los últimos 60 días.</p>`}</div>`;
}

async function loadBusquedas() {
  const cont = $("#admin-busquedas"); if (!cont) return;
  try {
    const { db, collection, getDocs } = await getFirestoreApi();
    const snap = await getDocs(collection(db, "busquedas"));
    const items = snap.docs.map((d) => ({ id: d.id, ...plain(d.data()) })).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    cont.innerHTML = items.length ? items.map((b) => `<div class="panel-item"><div class="panel-item__top">
      <div><strong>“${esc(b.texto)}”</strong><br><small class="field__hint">${esc(b.createdAt ? new Date(b.createdAt).toLocaleDateString("es-AR") : "")}${b.filtros ? " · " + esc(b.filtros) : ""} · ${Number(b.resultados) || 0} resultados</small></div>
      <div class="panel-actions"><button type="button" class="btn btn-ghost btn-sm" data-action="dismiss-busqueda" data-report-id="${esc(b.id)}">Archivar</button></div></div></div>`).join("")
      : `<p class="field__hint">Nadie dejó búsquedas sin resultado todavía.</p>`;
  } catch { cont.innerHTML = `<p class="field__hint">No se pudieron cargar (¿publicaste las reglas nuevas de Firestore?).</p>`; }
}

async function dismissBusqueda(id) {
  try {
    const { db, doc, deleteDoc } = await getFirestoreApi();
    await deleteDoc(doc(db, "busquedas", id));
    loadBusquedas();
  } catch { toast("No se pudo archivar.", { type: "error" }); }
}

async function loadPanelStats(list) {
  if (!list.length) return;
  try {
    const { db, doc, getDoc } = await getFirestoreApi();
    await Promise.all(list.map(async (p) => {
      const snap = await getDoc(doc(db, "stats", p.id));
      const s = snap.exists() ? snap.data() : {};
      const el = document.getElementById("stats-" + p.id);
      if (el) el.innerHTML = `<span><b>${Number(s.vistas) || 0}</b> visitas a la ficha</span><span><b>${Number(s.contactos) || 0}</b> contactos (WhatsApp o llamada)</span>`;
    }));
  } catch { /* estadísticas opcionales */ }
}

const MOTIVOS = { datos: "Datos incorrectos", contacto: "El contacto no funciona", matricula: "Dudas sobre la matrícula", contenido: "Contenido inapropiado", otro: "Otro" };
async function loadReportes() {
  const cont = $("#admin-reportes"); if (!cont) return;
  try {
    const { db, collection, getDocs } = await getFirestoreApi();
    const snap = await getDocs(collection(db, "reportes"));
    const items = snap.docs.map((d) => ({ id: d.id, ...plain(d.data()) })).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    cont.innerHTML = items.length ? items.map((r) => {
      const p = findProf(r.profId);
      const fecha = r.createdAt ? new Date(r.createdAt).toLocaleDateString("es-AR") : "";
      return `<div class="panel-item"><div class="panel-item__top">
        <div><strong>${esc(MOTIVOS[r.motivo] || r.motivo)}</strong> · ${esc(p?.nombre || "Ficha eliminada")}<br>
        <small class="field__hint">${esc(fecha)}${r.detalle ? " · “" + esc(r.detalle) + "”" : ""}</small></div>
        <div class="panel-actions">${p ? `<button type="button" class="btn btn-outline btn-sm" data-open="${esc(p.id)}">Ver ficha</button>` : ""}
        <button type="button" class="btn btn-ghost btn-sm" data-action="dismiss-report" data-report-id="${esc(r.id)}">Resolver</button></div></div></div>`;
    }).join("") : `<p class="field__hint">No hay reportes pendientes.</p>`;
  } catch { cont.innerHTML = `<p class="field__hint">No se pudieron cargar los reportes.</p>`; }
}

async function dismissReport(id) {
  try {
    const { db, doc, deleteDoc } = await getFirestoreApi();
    await deleteDoc(doc(db, "reportes", id));
    toast("Reporte resuelto"); loadReportes();
  } catch { toast("No se pudo resolver el reporte.", { type: "error" }); }
}

// ------------------------------------------------------------
// Formulario de ficha
// ------------------------------------------------------------
let formMap = null;
const lugaresState = { list: [], active: 0, markers: [] };
/** Campo de obras sociales: chips + sugerencias mientras se escribe. */
const obrasField = (() => {
  const input = $("#obras-input"), list = $("#obras-sug"), chips = $("#obras-chips"), hidden = $("#obras");
  let items = [], sugs = [], active = -1;
  const sync = () => {
    hidden.value = items.join(", ");
    chips.innerHTML = items.map((o, i) => `<li class="obra-chip"><span>${esc(o)}</span><button type="button" data-obra-del="${i}" aria-label="Quitar ${esc(o)}">×</button></li>`).join("");
    $$(".obras-quick [data-obra]").forEach((b) => { b.hidden = items.some((x) => fold(x) === fold(b.dataset.obra)); });
  };
  const close = () => { list.hidden = true; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); active = -1; };
  const add = (name) => {
    const c = canonObra(name);
    if (c && items.length < 30 && !items.some((x) => fold(x) === fold(c))) items.push(c);
    input.value = ""; close(); sync();
  };
  const show = () => {
    const q = input.value.trim();
    if (!q) return close();
    sugs = suggestObras(q, items);
    const exact = sugs.some((o) => fold(o.n) === fold(q));
    list.innerHTML = sugs.map((o, i) => `<li role="option" id="obras-sug-${i}" class="ac__item" data-i="${i}"><strong>${esc(o.n)}</strong><small>${esc(o.d)}</small></li>`).join("")
      + (exact ? "" : `<li role="option" id="obras-sug-${sugs.length}" class="ac__item" data-i="${sugs.length}"><strong>Agregar “${esc(canonObra(q))}”</strong><small>No está en la lista: se agrega igual</small></li>`);
    list.hidden = false; input.setAttribute("aria-expanded", "true"); active = -1;
  };
  const pick = (i) => add(i < sugs.length ? sugs[i].n : input.value);
  const move = (d) => {
    const n = list.children.length; if (!n) return;
    active = (active + d + n) % n;
    [...list.children].forEach((li, i) => li.setAttribute("aria-selected", String(i === active)));
    input.setAttribute("aria-activedescendant", list.children[active].id);
    list.children[active].scrollIntoView({ block: "nearest" });
  };
  input.addEventListener("input", show);
  input.addEventListener("keydown", (e) => {
    const q = input.value.trim();
    if (e.key === "ArrowDown") { e.preventDefault(); if (list.hidden) show(); move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      if (!q) return;
      if (active >= 0) pick(active);
      else if (sugs.length && [sugs[0].n, ...sugs[0].a].some((x) => fold(x).replace(/[^a-z0-9]/g, "").startsWith(fold(q).replace(/[^a-z0-9]/g, "")))) pick(0);
      else add(q);
    }
    else if (e.key === "Escape" && !list.hidden) { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === "Backspace" && !input.value && items.length) { items.pop(); sync(); }
  });
  input.addEventListener("blur", () => setTimeout(close, 150));
  list.addEventListener("mousedown", (e) => { const li = e.target.closest("[data-i]"); if (li) { e.preventDefault(); pick(+li.dataset.i); input.focus(); } });
  chips.addEventListener("click", (e) => { const b = e.target.closest("[data-obra-del]"); if (b) { items.splice(+b.dataset.obraDel, 1); sync(); input.focus(); } });
  $(".obras-quick").addEventListener("click", (e) => { const b = e.target.closest("[data-obra]"); if (b) add(b.dataset.obra); });
  return {
    set(values) { items = canonObras(values).slice(0, 30); input.value = ""; close(); sync(); },
    /** Suma lo que quedó escrito sin confirmar y devuelve la lista final. */
    commit() { if (input.value.trim()) add(input.value); return [...items]; }
  };
})();

const photo = createPhotoPicker({
  preview: $("#foto-preview"), input: $("#foto-input"), zoom: $("#foto-zoom"), zoomWrap: $("#foto-zoom-wrap"), removeBtn: $("#btn-foto-quitar"),
  onError: (m) => toast(m, { type: "error" })
});
const emptyLugar = () => ({ nombre: "", direccion: "", localidad: "", coords: null, geocodedFor: "" });

function setChecks(name, obj) { $$(`#form-profesional input[name="${name}"]`).forEach((i) => (i.checked = !!obj?.[i.value])); }
function getChecks(name) { return Object.fromEntries($$(`#form-profesional input[name="${name}"]`).map((i) => [i.value, i.checked])); }

function renderLugares() {
  const box = $("#lugares");
  box.innerHTML = lugaresState.list.map((l, i) => `
    <div class="lugar${i === lugaresState.active ? " is-active" : ""}" data-lugar="${i}">
      <div class="lugar__head">
        <span class="lugar__num" aria-hidden="true">${i + 1}</span>
        <strong>${lugaresState.list.length > 1 ? `Lugar ${i + 1}` : "Lugar de atención"}</strong>
        <span class="lugar__state ${l.coords ? "is-ok" : ""}">${l.coords ? "✓ Ubicado en el mapa" : "Sin ubicar en el mapa"}</span>
        ${lugaresState.list.length > 1 ? `<button type="button" class="btn btn-link btn-sm lugar__del" data-del-lugar="${i}" aria-label="Quitar el lugar ${i + 1}">Quitar</button>` : ""}
      </div>
      <div class="field">
        <label for="lugar-dir-${i}">Dirección o nombre del lugar</label>
        <input id="lugar-dir-${i}" class="lugar-dir" maxlength="160" placeholder="Ej: General Paz 985, Alta Gracia" value="${esc(l.direccion)}">
      </div>
      <div class="row">
        <div class="field">
          <label for="lugar-loc-${i}">Localidad</label>
          <input id="lugar-loc-${i}" class="lugar-loc" list="dl-localidades" maxlength="60" placeholder="Se completa sola" value="${esc(l.localidad)}">
        </div>
        <div class="field">
          <label for="lugar-nom-${i}">Nombre del espacio <span class="opt">(opcional)</span></label>
          <input id="lugar-nom-${i}" class="lugar-nom" maxlength="60" placeholder="Ej: Casa Espiral" value="${esc(l.nombre)}">
        </div>
      </div>
    </div>`).join("");
  $("#btn-add-lugar").hidden = lugaresState.list.length >= 3;
  lugaresState.list.forEach((l, i) => {
    const dir = $(`#lugar-dir-${i}`);
    attachAutocomplete(dir, {
      near: () => lugaresState.list[i].coords ? { lat: lugaresState.list[i].coords.lat, lon: lugaresState.list[i].coords.lng } : null,
      onPick: (pl) => {
        const L = lugaresState.list[i];
        L.direccion = pl.direccion; if (pl.localidad) L.localidad = pl.localidad;
        if (pl.nombre && !L.nombre) L.nombre = pl.nombre;
        L.coords = { lat: pl.lat, lng: pl.lng }; L.geocodedFor = L.direccion + L.localidad;
        lugaresState.active = i;
        renderLugares(); syncMarkers(true);
        toast(pl.exacto ? "Listo: ubicamos el lugar en el mapa." : "Ubicamos la calle. Arrastrá el marcador hasta la puerta exacta.");
      }
    });
  });
}

function readLugaresInputs() {
  lugaresState.list.forEach((l, i) => {
    const d = $(`#lugar-dir-${i}`), lo = $(`#lugar-loc-${i}`), n = $(`#lugar-nom-${i}`);
    if (d) l.direccion = d.value.trim();
    if (lo) l.localidad = lo.value.trim();
    if (n) l.nombre = n.value.trim();
  });
}

$("#lugares").addEventListener("focusin", (e) => {
  const card = e.target.closest("[data-lugar]"); if (!card) return;
  const i = +card.dataset.lugar;
  if (i !== lugaresState.active) {
    lugaresState.active = i;
    $$(".lugar", $("#lugares")).forEach((c) => c.classList.toggle("is-active", +c.dataset.lugar === i));
    syncMarkers(true, true);
  }
});
$("#lugares").addEventListener("input", (e) => {
  readLugaresInputs();
  // Si la persona escribe la dirección a mano, intentamos detectar la localidad.
  if (e.target.classList.contains("lugar-dir")) {
    const i = +e.target.closest("[data-lugar]").dataset.lugar, l = lugaresState.list[i], loc = $(`#lugar-loc-${i}`);
    const found = detectLocalidad(l.direccion);
    if (found && !loc.value.trim()) { loc.value = found; l.localidad = found; }
  }
});
$("#lugares").addEventListener("click", (e) => {
  const del = e.target.closest("[data-del-lugar]"); if (!del) return;
  readLugaresInputs();
  lugaresState.list.splice(+del.dataset.delLugar, 1);
  lugaresState.active = 0;
  renderLugares(); syncMarkers(true);
});
$("#btn-add-lugar").addEventListener("click", () => {
  readLugaresInputs();
  if (lugaresState.list.length >= 3) return;
  lugaresState.list.push(emptyLugar());
  lugaresState.active = lugaresState.list.length - 1;
  renderLugares(); syncMarkers(false);
  $(`#lugar-dir-${lugaresState.active}`)?.focus();
});

$("#btn-mi-ubicacion").addEventListener("click", (e) => {
  if (!navigator.geolocation) { toast("Tu dispositivo no permite compartir la ubicación.", { type: "error" }); return; }
  const btn = e.currentTarget; btn.disabled = true;
  navigator.geolocation.getCurrentPosition(async (pos) => {
    readLugaresInputs();
    const i = lugaresState.active, l = lugaresState.list[i];
    l.coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
    const pl = await reverse(l.coords.lat, l.coords.lng);
    if (pl) {
      if (!l.direccion) l.direccion = pl.direccion;
      if (!l.localidad && pl.localidad) l.localidad = pl.localidad;
    }
    l.geocodedFor = l.direccion + l.localidad;
    btn.disabled = false;
    renderLugares(); syncMarkers(true);
    toast(pl ? "Ubicación cargada. Revisá que la dirección sea correcta." : "Marcamos tu ubicación en el mapa. Completá la dirección.");
  }, () => { btn.disabled = false; toast("No pudimos acceder a tu ubicación.", { type: "error" }); }, { enableHighAccuracy: true, timeout: 12000 });
});

async function initFormMap() {
  try {
    const L = await loadLeaflet();
    if (!formMap) {
      formMap = createMap(L, $("#form-map"), { zoom: 12 });
      formMap.on("click", async (e) => {
        readLugaresInputs();
        const i = lugaresState.active, l = lugaresState.list[i];
        if (!l) return;
        l.coords = { lat: e.latlng.lat, lng: e.latlng.lng };
        l.geocodedFor = l.direccion + l.localidad;
        syncMarkers(false); updateLugarState(i);
        if (!l.direccion || !l.localidad) {
          const pl = await reverse(l.coords.lat, l.coords.lng);
          if (pl) {
            if (!l.direccion) { l.direccion = pl.direccion; const d = $(`#lugar-dir-${i}`); if (d) d.value = pl.direccion; }
            if (!l.localidad && pl.localidad) { l.localidad = pl.localidad; const lo = $(`#lugar-loc-${i}`); if (lo) lo.value = pl.localidad; }
            l.geocodedFor = l.direccion + l.localidad;
          }
        }
      });
    }
    syncMarkers(true);
    setTimeout(() => formMap.invalidateSize(), 120);
  } catch { $("#form-map").textContent = "No se pudo cargar el mapa."; }
}

function updateLugarState(i) {
  const st = $(`.lugar[data-lugar="${i}"] .lugar__state`);
  if (st) { const ok = !!lugaresState.list[i]?.coords; st.textContent = ok ? "✓ Ubicado en el mapa" : "Sin ubicar en el mapa"; st.classList.toggle("is-ok", ok); }
}

function syncMarkers(fit, onlyFocus = false) {
  const L = window.L; if (!L || !formMap) return;
  if (!onlyFocus) {
    lugaresState.markers.forEach((m) => m?.remove());
    lugaresState.markers = lugaresState.list.map((l, i) => {
      if (!l.coords) return null;
      const m = L.marker([l.coords.lat, l.coords.lng], { draggable: true, icon: terracottaIcon(L), title: `Lugar ${i + 1}` }).addTo(formMap);
      m.on("dragend", () => { const ll = m.getLatLng(); lugaresState.list[i].coords = { lat: ll.lat, lng: ll.lng }; lugaresState.list[i].geocodedFor = lugaresState.list[i].direccion + lugaresState.list[i].localidad; });
      m.on("click", () => { lugaresState.active = i; $$(".lugar").forEach((c) => c.classList.toggle("is-active", +c.dataset.lugar === i)); });
      return m;
    });
  }
  lugaresState.markers.forEach((m, i) => m?.setOpacity(i === lugaresState.active ? 1 : 0.55));
  if (!fit) return;
  const act = lugaresState.list[lugaresState.active]?.coords;
  if (act) formMap.setView([act.lat, act.lng], 16);
  else {
    const pts = lugaresState.list.filter((l) => l.coords).map((l) => [l.coords.lat, l.coords.lng]);
    if (pts.length) formMap.fitBounds(pts, { padding: [30, 30], maxZoom: 15 }); else formMap.setView(MAP_CENTER, 12);
  }
}

async function openForm(id) {
  if (!state.user) { openPanel(); return; }
  const p = id ? findProf(id) : null;
  if (p && p.uid !== state.user.uid && !state.isAdmin) { toast("Sólo podés editar tus propias fichas.", { type: "error" }); return; }
  const form = $("#form-profesional");
  form.reset();
  $$(".field.has-error", form).forEach((f) => f.classList.remove("has-error"));
  $$(".field__error", form).forEach((x) => x.remove());
  $("#form-title").textContent = p ? "Editar ficha" : "Crear mi ficha";
  $("#anuncio-id").value = p?.id || "";
  $("#nombre").value = p?.nombre ?? (state.user.displayName || "");
  $("#matricula").value = p?.matricula || "";
  $("#categoria").value = p?.categoria || CATEGORIAS[0].value;
  $("#profesionAfin").value = p?.profesionAfin || "";
  $("#terapia").value = p?.terapia || "";
  $("#specialties").value = p?.sintomas || "";
  setChecks("mod", p?.modalidades); setChecks("pub", p?.atencion); setChecks("fmt", p?.terapias); setChecks("ext", p?.extras); setChecks("hor", p?.horarioMarcado);
  $("#horarios").value = p?.horarios || "";
  obrasField.set(p?.obras || []);
  $("#precio").value = p?.precio || "";
  $("#whatsapp").value = p ? (p.whatsapp ? formatWhatsApp(p.whatsapp) : p.whatsappRaw) : "";
  $("#email-contacto").value = p?.email || (p ? "" : state.user.email || "");
  $("#instagram").value = p?.instagram || ""; $("#web").value = p?.web || "";
  $("#linkedin").value = p?.linkedin || ""; $("#facebook").value = p?.facebook || "";
  lugaresState.list = p?.lugares.length ? p.lugares.map((l) => ({ ...l, coords: l.coords ? { ...l.coords } : null, geocodedFor: l.coords ? l.direccion + l.localidad : "" })) : [emptyLugar()];
  lugaresState.active = 0;
  renderLugares();
  $("#googleMaps").value = p?.googleMaps || "";
  $("#aboutMe").value = p?.sobreMi || "";
  $("#activo").checked = p ? p.activo : true;
  $("#aceptaNuevos").checked = p ? p.aceptaNuevos : true;
  photo.reset({ url: p ? fotoUrl(p) : "", initials: initials($("#nombre").value || "?"), color: avatarColor(p?.id || state.user.uid) });
  $("#acepto").checked = !!p;
  updateAfin(); updateWaPreview(); updateAboutCount();
  closeDialog($("#dlg-ficha"));
  openDialog($("#dlg-form"));
  initFormMap();
}

function updateAfin() {
  const afin = $("#categoria").value === "Afín a la salud mental";
  $("#field-afin").hidden = !afin;
  $("#profesionAfin").required = afin;
}
function updateWaPreview() {
  const raw = $("#whatsapp").value, n = normalizeWhatsApp(raw), hint = $("#whatsapp-preview");
  hint.classList.remove("is-ok", "is-err");
  if (!raw.trim()) { hint.textContent = "Con característica. Lo convertimos solo al formato internacional."; return; }
  if (n) { hint.innerHTML = `✓ Se verá como <strong>${esc(formatWhatsApp(n))}</strong> · <a href="https://wa.me/${n}" target="_blank" rel="noopener">probar</a>`; hint.classList.add("is-ok"); }
  else { hint.textContent = "Revisá el número: incluí la característica (ej: 3547 o 351) sin el 0."; hint.classList.add("is-err"); }
}
function updateAboutCount() { $("#about-count").textContent = $("#aboutMe").value.length; }
$("#categoria").addEventListener("change", updateAfin);
$("#whatsapp").addEventListener("input", updateWaPreview);
$("#aboutMe").addEventListener("input", updateAboutCount);

function fieldError(el, msg) {
  const field = el.closest(".field") || el.closest(".check")?.parentElement;
  if (!field) return;
  field.classList.add("has-error");
  if (!field.querySelector(".field__error")) field.insertAdjacentHTML("beforeend", `<small class="field__error">${esc(msg)}</small>`);
}

function validateForm() {
  const form = $("#form-profesional");
  $$(".field.has-error", form).forEach((f) => f.classList.remove("has-error"));
  $$(".field__error", form).forEach((x) => x.remove());
  const errors = [];
  const req = (id, msg) => { const el = $("#" + id); if (!el.value.trim()) { fieldError(el, msg); errors.push(el); } };
  req("nombre", "Completá tu nombre.");
  req("matricula", "La matrícula es obligatoria.");
  req("terapia", "Contanos tu enfoque.");
  if (!$("#field-afin").hidden) req("profesionAfin", "Indicá tu profesión.");
  if (!normalizeWhatsApp($("#whatsapp").value)) { fieldError($("#whatsapp"), "Número inválido."); errors.push($("#whatsapp")); }
  const em = $("#email-contacto").value.trim();
  if (em && !safeEmail(em)) { fieldError($("#email-contacto"), "Email inválido."); errors.push($("#email-contacto")); }
  for (const [name, group, msg] of [["mod", "g-modalidad", "Elegí al menos una modalidad."], ["pub", "g-atencion", "Elegí al menos una franja de edad."], ["fmt", "g-terapias", "Elegí al menos un formato."]]) {
    if (!Object.values(getChecks(name)).some(Boolean)) { const g = $("#" + group); fieldError(g, msg); errors.push(g.querySelector("input")); }
  }
  for (const id of ["instagram", "web", "linkedin", "facebook"]) {
    const v = $("#" + id).value.trim();
    if (v && !safeUrl(v, id)) { fieldError($("#" + id), "Link inválido."); errors.push($("#" + id)); }
  }
  const gm = $("#googleMaps").value.trim();
  if (gm && !safeGoogleMaps(gm)) { fieldError($("#googleMaps"), "Pegá un link de Google Maps (maps.app.goo.gl o google.com/maps)."); errors.push($("#googleMaps")); }
  if (!$("#acepto").checked) { fieldError($("#acepto"), "Necesitamos tu confirmación."); errors.push($("#acepto")); }
  if (errors.length) { errors[0].focus(); errors[0].scrollIntoView({ block: "center", behavior: "smooth" }); }
  return !errors.length;
}

$("#form-profesional").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!state.user) return openPanel();
  if (!validateForm()) { toast("Revisá los campos marcados.", { type: "error" }); return; }
  const btn = $("#btn-submit"); btn.disabled = true; btn.textContent = "Guardando…";

  const id = $("#anuncio-id").value;
  const prev = id ? findProf(id) : null;
  readLugaresInputs();
  const lugares = [];
  for (const l of lugaresState.list) {
    if (!l.direccion && !l.localidad && !l.coords) continue;
    let coords = l.coords;
    // Escrita a mano sin elegir sugerencia: intentamos ubicarla igual.
    if (l.direccion && (!coords || l.geocodedFor !== l.direccion + l.localidad) && !l.coords) coords = await geocode(l.direccion, l.localidad);
    lugares.push({ nombre: l.nombre.slice(0, 60), direccion: l.direccion.slice(0, 160), localidad: (l.localidad || detectLocalidad(l.direccion)).slice(0, 60),
      lat: coords ? +coords.lat.toFixed(6) : null, lng: coords ? +coords.lng.toFixed(6) : null });
  }
  const first = lugares.find((l) => l.lat != null);

  const modalidades = getChecks("mod");
  const categoria = $("#categoria").value;
  const data = {
    uid: prev?.uid || state.user.uid,
    nombre: $("#nombre").value.trim(),
    matricula: $("#matricula").value.trim(),
    categoria,
    profesionAfin: categoria === "Afín a la salud mental" ? $("#profesionAfin").value.trim() : "",
    terapia: $("#terapia").value.trim(),
    sintomas: $("#specialties").value.trim(),
    modalidades,
    modalidad: modalidadLegacy(modalidades),
    atencion: getChecks("pub"),
    terapias: getChecks("fmt"),
    extras: { ...getChecks("ext"), ...getChecks("hor") },
    horarios: $("#horarios").value.trim(),
    obras_array: obrasField.commit().slice(0, 30),
    precio: $("#precio").value.trim(),
    whatsapp: normalizeWhatsApp($("#whatsapp").value),
    email: safeEmail($("#email-contacto").value) || "",
    instagram: safeUrl($("#instagram").value, "instagram") || "",
    web: safeUrl($("#web").value) || "",
    linkedin: safeUrl($("#linkedin").value) || "",
    facebook: safeUrl($("#facebook").value, "facebook") || "",
    lugares,
    googleMaps: safeGoogleMaps($("#googleMaps").value) || "",
    // Campos de compatibilidad (versiones anteriores y filtros)
    localidad: lugares[0]?.localidad || "",
    direcciones_array: lugares.map((l) => l.direccion).filter(Boolean),
    coordenadas: first ? { lat: first.lat, lng: first.lng } : null,
    sobreMi: $("#aboutMe").value.trim(),
    activo: $("#activo").checked,
    aceptaNuevos: $("#aceptaNuevos").checked,
    verificado: prev?.verificado || false
  };
  // Foto: nueva, quitada o la misma de antes
  const fotoData = photo.changed ? photo.export() : "";
  if (photo.changed && !fotoData) toast("No pudimos procesar la foto; probá con otra.", { type: "error" });
  data.foto = fotoData ? Date.now() : (photo.removed ? 0 : (prev?.foto || 0));

  try {
    const api = await getFirestoreApi();
    const { db, doc, collection, setDoc, serverTimestamp, getDoc, deleteDoc } = api;
    data.updatedAt = serverTimestamp();
    let savedId = id;
    if (id) {
      // setDoc reemplaza el documento completo (limpia campos viejos), conservando la fecha de alta.
      const current = await getDoc(doc(db, "profesionales", id));
      const createdAt = current.exists() ? current.data().createdAt : null;
      if (createdAt) data.createdAt = createdAt;
      await setDoc(doc(db, "profesionales", id), data);
      toast("¡Ficha actualizada!");
    } else {
      data.createdAt = serverTimestamp();
      const ref = doc(collection(db, "profesionales"));
      savedId = ref.id;
      await setDoc(ref, data);
      notifyAdmin({ tipo: "ficha", id: ref.id });
      toast("¡Tu ficha ya está publicada!", { action: { label: "Ver", run: () => openFicha(ref.id) }, timeout: 7000 });
    }
    // La foto va en su propio documento (no pesa en el listado)
    try {
      if (fotoData) await setDoc(doc(db, "fotos", savedId), { uid: data.uid, data: fotoData, updatedAt: serverTimestamp() });
      else if (photo.removed) await deleteDoc(doc(db, "fotos", savedId));
    } catch (e) { console.error(e); toast("La ficha se guardó, pero no pudimos subir la foto.", { type: "error", timeout: 6000 }); }
    closeDialog($("#dlg-form"));
    await loadProfesionales();
    if ($("#dlg-panel").open) renderPanel();
  } catch (err) {
    console.error(err);
    toast(err.code === "permission-denied" ? "No tenés permiso para guardar esta ficha." : "No se pudo guardar. Revisá tu conexión e intentá de nuevo.", { type: "error", timeout: 6000 });
  } finally { btn.disabled = false; btn.textContent = "Guardar ficha"; }
});

async function deleteProf(id) {
  const p = findProf(id);
  if (!p || !confirm(`¿Eliminar definitivamente la ficha de ${p.nombre}? Si sólo querés dejar de recibir consultas, podés pausarla.`)) return;
  try {
    const { db, doc, deleteDoc } = await getFirestoreApi();
    if (p.foto) await deleteDoc(doc(db, "fotos", id)).catch(() => {});
    await deleteDoc(doc(db, "profesionales", id));
    closeDialog($("#dlg-ficha"));
    toast("Ficha eliminada");
    state.saved.delete(id); writeJSON(LS.saved, [...state.saved]); updateSavedCount();
    await loadProfesionales();
    if ($("#dlg-panel").open) renderPanel();
  } catch (err) { console.error(err); toast("No se pudo eliminar.", { type: "error" }); }
}

/** Arma el documento completo de Firestore a partir de una ficha normalizada. */
function toDoc(p) {
  return {
    uid: p.uid, nombre: p.nombre, matricula: p.matricula, categoria: p.categoria, profesionAfin: p.profesionAfin,
    terapia: p.terapia, sintomas: p.sintomas, modalidades: p.modalidades, modalidad: modalidadLegacy(p.modalidades),
    atencion: p.atencion, terapias: p.terapias, extras: { ...p.extras, ...p.horarioMarcado }, horarios: p.horarios, obras_array: p.obras, precio: p.precio, whatsapp: p.whatsapp,
    email: p.email || "", instagram: p.instagram || "", web: p.web || "", linkedin: p.linkedin || "", facebook: p.facebook || "",
    lugares: p.lugares.map((l) => ({ nombre: l.nombre, direccion: l.direccion, localidad: l.localidad, lat: l.coords?.lat ?? null, lng: l.coords?.lng ?? null })),
    googleMaps: p.googleMaps || "", foto: p.foto || 0, aceptaNuevos: p.aceptaNuevos,
    localidad: p.localidad, direcciones_array: p.direcciones.slice(0, 3), coordenadas: p.coords, sobreMi: p.sobreMi,
    activo: p.activo, verificado: p.verificado
  };
}

/** Meses desde la última actualización de la ficha. */
function staleMonths(p) {
  return p.updatedAt ? Math.floor((Date.now() - p.updatedAt) / (30.44 * 864e5)) : 0;
}

/** "Está todo al día": vuelve a guardar la ficha tal cual, con la fecha de hoy. */
async function confirmUpToDate(id, nuevos = null) {
  const p = findProf(id); if (!p) return;
  try {
    const { db, doc, getDoc, setDoc, serverTimestamp } = await getFirestoreApi();
    const ref = doc(db, "profesionales", id);
    const current = await getDoc(ref);
    const data = { ...toDoc(p), updatedAt: serverTimestamp() };
    if (nuevos !== null) data.aceptaNuevos = nuevos;
    if (current.exists() && current.data().createdAt) data.createdAt = current.data().createdAt;
    await setDoc(ref, data);
    toast(nuevos === false ? "Listo: tu ficha muestra “Sin turnos por ahora”. Cuando vuelvas a tener lugar, cambialo desde acá." : "¡Gracias! Tu ficha figura como confirmada hoy.");
    await loadProfesionales();
    if ($("#dlg-panel").open) renderPanel();
  } catch (err) {
    console.error(err);
    toast(err.code === "permission-denied" ? "No se pudo guardar: a la ficha le faltan datos obligatorios. Editala y guardala." : "No se pudo guardar. Revisá tu conexión.", { type: "error", timeout: 6000 });
  }
}

async function updateFlag(id, field) {
  const p = findProf(id); if (!p) return;
  try {
    const { db, doc, getDoc, setDoc, serverTimestamp } = await getFirestoreApi();
    const ref = doc(db, "profesionales", id);
    const current = await getDoc(ref);
    const data = { ...toDoc(p), [field]: !p[field], updatedAt: serverTimestamp() };
    if (current.exists() && current.data().createdAt) data.createdAt = current.data().createdAt;
    await setDoc(ref, data);
    toast(field === "activo" ? (p.activo ? "Ficha pausada: no aparece en el listado" : "Ficha visible otra vez")
      : field === "aceptaNuevos" ? (p.aceptaNuevos ? "Listo: tu ficha muestra “Sin turnos por ahora”" : "Listo: tu ficha muestra que tomás pacientes nuevos")
      : (p.verificado ? "Verificación quitada" : "Matrícula verificada"));
    await loadProfesionales();
    if ($("#dlg-ficha").open) openFicha(id);
    if ($("#dlg-panel").open) renderPanel();
  } catch (err) {
    console.error(err);
    toast(err.code === "permission-denied" ? "No se pudo actualizar: a la ficha le faltan datos obligatorios. Editala y guardala." : "No se pudo actualizar.", { type: "error", timeout: 6000 });
  }
}


// ------------------------------------------------------------
// Guía "¿No sabés por dónde empezar?" (preguntas → una o más profesiones)
// ------------------------------------------------------------
// Cada respuesta suma puntos a una o más profesiones; el resultado muestra la principal
// y, si corresponde, las que conviene sumar (resultados combinados).
const PSI = "Psicólogo/a", PSQ = "Psiquiatra", AT = "Acompañante Terapéutico", PP = "Psicopedagogo/a",
  TO = "Terapista Ocupacional", ART = "Arteterapeuta", DAI = "DAI",
  FONO = "Fonoaudiólogo/a", PSM = "Psicomotricista";
const CHICOS = ["ninos", "adolescentes"];
const GUIA = [
  { key: "para", q: "¿Para quién es la consulta?", opts: [
    { v: "adultos", t: "Para mí (adulto/a)" }, { v: "adolescentes", t: "Para un/a adolescente" }, { v: "ninos", t: "Para un niño o niña" },
    { v: "terceraEdad", t: "Para una persona mayor" }, { v: "pareja", t: "Para una pareja" }, { v: "familia", t: "Para la familia" }] },
  { key: "que", multi: 3, q: "¿Qué está pasando?", hint: "Podés elegir hasta 3. No hace falta tener un diagnóstico.", opts: [
    { v: "ansiedad", t: "Ansiedad, estrés o ataques de pánico", s: { [PSI]: 3, [PSQ]: 1 } },
    { v: "animo", t: "Tristeza, desánimo o falta de ganas", s: { [PSI]: 3, [PSQ]: 1 } },
    { v: "duelo", t: "Una pérdida o un duelo", s: { [PSI]: 3, [ART]: 1 } },
    { v: "vinculos", t: "Conflictos en la pareja, la familia o el trabajo", s: { [PSI]: 3 } },
    { v: "sueno", t: "Problemas para dormir, comer o concentrarse", s: { [PSI]: 2, [PSQ]: 2 } },
    { v: "consumo", t: "Consumo de alcohol u otras sustancias", s: { [PSI]: 2, [PSQ]: 2, [AT]: 2 } },
    { v: "crisis", t: "Una crisis fuerte, escuchar voces o ideas muy raras", s: { [PSQ]: 4, [AT]: 2, [PSI]: 1 }, urgente: true },
    { v: "aprendizaje", t: "Dificultades en la escuela o para aprender", para: ["ninos", "adolescentes", "adultos"], s: { [PP]: 4, [PSI]: 1, [TO]: 1 } },
    { v: "desarrollo", t: "Dudas sobre el desarrollo (lenguaje, atención, TEA, TDAH)", para: CHICOS, s: { [PSQ]: 2, [PP]: 2, [TO]: 2, [FONO]: 2, [PSI]: 1 } },
    { v: "lenguaje", t: "Habla poco, tarde, no se le entiende o tartamudea", para: CHICOS, s: { [FONO]: 4, [PP]: 1 } },
    { v: "lectoescritura", t: "Le cuesta leer, escribir o seguir consignas", para: CHICOS, s: { [PP]: 3, [FONO]: 2 } },
    { v: "motor", t: "Torpeza, caídas o le cuesta moverse y jugar con el cuerpo", para: CHICOS, s: { [PSM]: 4, [TO]: 1 } },
    { v: "hitos", t: "Tardó en sentarse, gatear o caminar", para: ["ninos"], s: { [PSM]: 4, [TO]: 1, [FONO]: 1 } },
    { v: "inquietud", t: "No para de moverse, o al revés, casi no juega ni explora", para: CHICOS, s: { [PSM]: 3, [PSI]: 1, [TO]: 1 } },
    { v: "voz", t: "Disfonía, ronquera, problemas de audición o para tragar", para: ["ninos", "adolescentes", "adultos", "terceraEdad"], s: { [FONO]: 4 } },
    { v: "habla", t: "Le cuesta hablar o encontrar las palabras (por ejemplo, después de un ACV)", para: ["adultos", "terceraEdad"], s: { [FONO]: 4, [TO]: 1 } },
    { v: "equilibrio", t: "Inestabilidad, miedo a caerse o pérdida de movilidad", para: ["adultos", "terceraEdad"], s: { [PSM]: 3, [TO]: 2 } },
    { v: "conducta", t: "Berrinches, conducta o dificultad para relacionarse", para: CHICOS, s: { [PSI]: 3, [PP]: 1, [TO]: 1 } },
    { v: "sensorial", t: "Le molestan ruidos o texturas, o le cuesta coordinar movimientos", para: CHICOS, s: { [TO]: 4, [PSM]: 1 } },
    { v: "inclusion", t: "Apoyo para la inclusión escolar (DAI, MAI, CUD)", para: CHICOS, s: { [DAI]: 4, [PP]: 1 } },
    { v: "memoria", t: "Olvidos, desorientación o deterioro", para: ["terceraEdad", "adultos"], s: { [PSQ]: 2, [TO]: 2, [AT]: 1, [PSI]: 1 } },
    { v: "autonomia", t: "Ganar autonomía en las actividades diarias", s: { [TO]: 4, [AT]: 1 } },
    { v: "palabras", t: "Cuesta poner en palabras lo que se siente", s: { [ART]: 3, [PSI]: 1 } },
    { v: "medicacion", t: "Ya hay un diagnóstico o una medicación para revisar", s: { [PSQ]: 4 } },
    { v: "nose", t: "No sé bien, quiero hablar con alguien", s: { [PSI]: 2 } }] },
  { key: "impacto", q: "¿Cuánto afecta el día a día?", opts: [
    { v: "leve", t: "Molesta, pero se puede seguir con la rutina", s: { [PSI]: 1, [ART]: 1 } },
    { v: "medio", t: "Cuesta bastante sostener el trabajo, la escuela o la casa", s: { [PSI]: 1, [PSQ]: 1, [TO]: 1, [PP]: 1 } },
    { v: "alto", t: "Casi no se pueden hacer las cosas o hace falta alguien cerca", s: { [PSQ]: 2, [AT]: 2, [TO]: 1 } },
    { v: "tratamiento", t: "Ya hay un tratamiento y se busca sumar apoyo", s: { [AT]: 2, [TO]: 1, [FONO]: 1, [PSM]: 1, [DAI]: 1, [ART]: 1 } }] },
  { key: "ayuda", multi: 2, q: "¿Qué tipo de ayuda te imaginás?", hint: "Podés elegir hasta 2.", opts: [
    { v: "hablar", t: "Un espacio para hablar y entender lo que pasa", s: { [PSI]: 3 } },
    { v: "evaluar", t: "Una evaluación o un diagnóstico", s: { [PSQ]: 2, [PP]: 2, [PSI]: 1 } },
    { v: "medicacion", t: "Saber si hace falta medicación", s: { [PSQ]: 3 } },
    { v: "practico", t: "Trabajo práctico con rutinas, actividades y habilidades", s: { [TO]: 3, [PP]: 1 } },
    { v: "compania", t: "Alguien que acompañe en la casa, la calle o la escuela", s: { [AT]: 3, [DAI]: 2 } },
    { v: "expresar", t: "Expresarse con arte, juego o movimiento", s: { [ART]: 3, [PSM]: 2 } },
    { v: "comunicar", t: "Mejorar el lenguaje, el habla, la voz o la comunicación", s: { [FONO]: 4 } },
    { v: "cuerpo", t: "Trabajar con el cuerpo, el movimiento y la coordinación", s: { [PSM]: 4, [TO]: 1 } },
    { v: "nose", t: "No sé, que me orienten", s: {} }] },
  { key: "como", q: "¿Cómo preferís la atención?", opts: [
    { v: "presencial", t: "En consultorio" }, { v: "online", t: "Online (videollamada)" }, { v: "domicilio", t: "A domicilio" }, { v: "", t: "Me da igual" }] }
];
const GUIA_TXT = {
  [PSI]: "Un espacio para poner en palabras lo que pasa: ansiedad, ánimo, duelos, vínculos. También en formato de pareja o familiar.",
  [PSQ]: "La especialidad médica que diagnostica y, si hace falta, indica medicación. Suele trabajar junto con psicología.",
  [PP]: "Evalúa y acompaña las dificultades para aprender y lo que pasa en la escuela.",
  [TO]: "Trabaja las actividades de todos los días (vestirse, comer, jugar, escribir, organizarse) para hacerlas con más autonomía.",
  [ART]: "Usa el arte para expresar y elaborar lo que cuesta poner en palabras.",
  [FONO]: "Evalúa y trata el lenguaje, el habla, la voz, la audición y la deglución.",
  [PSM]: "Acompaña el desarrollo a través del cuerpo, el movimiento y el juego.",
  [AT]: "Sostiene en la vida cotidiana (casa, calle, escuela), en coordinación con el equipo tratante.",
  [DAI]: "La DAI (también llamada MAI o maestra integradora) acompaña dentro del aula, junto con la escuela, la familia y los profesionales."
};
let guiaStep = 0, guiaAns = {}, guiaFilters = [];

const guiaOpts = (g) => g.opts.filter((o) => !o.para || o.para.includes(guiaAns.para));
const guiaVals = (key) => [].concat(guiaAns[key] ?? []);

function guiaScores() {
  const score = {};
  const add = (s = {}) => Object.entries(s).forEach(([c, v]) => { score[c] = (score[c] || 0) + v; });
  GUIA.forEach((g) => guiaVals(g.key).forEach((v) => add(g.opts.find((o) => o.v === v)?.s)));
  const chicos = CHICOS.includes(guiaAns.para);
  if (!chicos) delete score[DAI];                       // la DAI trabaja en la escuela
  if (chicos) [PP, FONO, PSM].forEach((c) => { if (score[c]) score[c] += 1; });
  if (guiaAns.para === "terceraEdad") [AT, TO].forEach((c) => { if (score[c]) score[c] += 1; });
  if (["pareja", "familia"].includes(guiaAns.para)) score[PSI] = (score[PSI] || 0) + 2;
  if (!Object.keys(score).length) score[PSI] = 1;
  const orden = CATEGORIAS.map((c) => c.value);          // desempate: el orden habitual
  const ranking = Object.entries(score).filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1] || orden.indexOf(a[0]) - orden.indexOf(b[0]));
  const top = ranking[0][1];
  return ranking.filter(([, v], i) => i === 0 || v >= Math.max(3, top * 0.5)).slice(0, 3).map(([c]) => c);
}

/** Filtros para una profesión: si no hay nadie, los va aflojando. */
function guiaBuscar(cat, activos) {
  const para = guiaAns.para;
  const base = { q: "", cat: "", mod: "", pub: "", fmt: "", loc: "", obra: "", extra: "" };
  const f0 = { ...base, cat, pub: ["ninos", "adolescentes", "adultos", "terceraEdad"].includes(para) ? para : "",
    fmt: cat === PSI && ["pareja", "familia"].includes(para) ? para : "", mod: guiaAns.como || "" };
  for (const f of [f0, { ...f0, mod: "" }, { ...f0, pub: "", fmt: "" }, { ...base, cat }]) {
    const n = filterProfesionales(activos, f).length;
    if (n) return { f, n };
  }
  return { f: { ...base, cat }, n: 0 };
}

function renderGuia() {
  const body = $("#guia-body");
  if (guiaStep < GUIA.length) {
    const g = GUIA[guiaStep], opts = guiaOpts(g);
    if (g.multi) guiaAns[g.key] = guiaVals(g.key).filter((v) => opts.some((o) => o.v === v));
    const sel = guiaVals(g.key);
    body.innerHTML = `<div class="guia__progress" aria-hidden="true">${GUIA.map((_, i) => `<span class="${i <= guiaStep ? "is-on" : ""}"></span>`).join("")}</div>
      <p class="guia__step">Pregunta ${guiaStep + 1} de ${GUIA.length}</p>
      <h3 class="guia__q" tabindex="-1">${esc(g.q)}</h3>
      ${g.hint ? `<p class="field__hint">${esc(g.hint)}</p>` : ""}
      <div class="guia__opts">${opts.map((o) => `<button type="button" class="guia__opt" data-guia-val="${esc(o.v)}"${g.multi ? ` aria-pressed="${sel.includes(o.v)}"` : ""}>${esc(o.t)}</button>`).join("")}</div>
      <div class="guia__foot">${guiaStep ? `<button type="button" class="btn btn-ghost btn-sm" data-guia-back>← Volver</button>` : "<span></span>"}
      ${g.multi ? `<button type="button" class="btn btn-primary btn-sm" data-guia-next${sel.length ? "" : " disabled"}>Siguiente →</button>` : ""}
      <p class="guia__urgent">¿Es una urgencia? <a href="tel:08009990091">0800 999 0091</a></p></div>`;
    body.querySelector(".guia__q").focus();
    return;
  }
  const activos = state.all.filter((p) => p.activo);
  const cats = guiaScores();
  const res = cats.map((cat) => ({ cat, ...guiaBuscar(cat, activos) }));
  guiaFilters = res.map((r) => r.f);
  const label = (cat) => { const l = CATEGORIAS.find((c) => c.value === cat)?.label || cat; return l.charAt(0).toUpperCase() + l.slice(1); };
  const enFrase = (cat) => cat === DAI ? "una DAI (apoyo a la inclusión)" : label(cat).toLowerCase();
  const urgente = guiaVals("que").some((v) => GUIA[1].opts.find((o) => o.v === v)?.urgente);
  const card = (r, i) => `<div class="guia__rec${i ? "" : " is-main"}">
      <div class="guia__rec-head"><h4>${esc(label(r.cat))}</h4>
        <span class="guia__rec-n">${r.n ? `${r.n} ${r.n === 1 ? "profesional" : "profesionales"}` : "Aún sin fichas"}</span></div>
      <p>${esc(GUIA_TXT[r.cat] || "")}</p>
      ${r.n ? `<button type="button" class="btn ${i ? "btn-outline" : "btn-primary"} btn-sm" data-guia-ver="${i}">Ver ${r.cat === DAI ? "DAI" : esc(label(r.cat).toLowerCase())}</button>` : ""}
    </div>`;
  const algunos = res.some((r) => r.n);
  body.innerHTML = `<div class="guia__result">
      <p class="guia__step">Nuestra sugerencia</p>
      <h3 class="guia__q" tabindex="-1">${res.length > 1 ? `Empezá por ${esc(enFrase(res[0].cat))} y sumá ${res.slice(1).map((r) => esc(enFrase(r.cat))).join(" o ")}` : `Empezá por ${esc(enFrase(res[0].cat))}`}</h3>
      ${urgente ? `<p class="guia__alert">Si hay riesgo para vos o para otra persona, no esperes: llamá al <a href="tel:08009990091">0800 999 0091</a>, al 107 o al 911, o acercate a la guardia más cercana.</p>` : ""}
      ${res.length > 1 ? `<p>Estas profesiones muchas veces trabajan juntas. Podés empezar por la primera: quien te atienda te va a orientar con el resto.</p>` : ""}
      <div class="guia__recs">${res.map(card).join("")}</div>
      <div class="guia__actions">
        ${algunos ? "" : `<button type="button" class="btn btn-primary btn-sm" data-guia-ver="todos">Ver el listado completo</button>`}
        <button type="button" class="btn btn-ghost btn-sm" data-guia-restart>Empezar de nuevo</button>
      </div>
      <p class="field__hint">Es una orientación general, no reemplaza una consulta. Si estás en riesgo, llamá al <a href="tel:08009990091">0800 999 0091</a>, al 107 o al 911.</p>
    </div>`;
  body.querySelector(".guia__q").focus();
}

$("#guia-body").addEventListener("click", (e) => {
  const opt = e.target.closest("[data-guia-val]");
  if (opt) {
    const g = GUIA[guiaStep], v = opt.dataset.guiaVal;
    if (!g.multi) { guiaAns[g.key] = v; guiaStep++; renderGuia(); return; }
    let sel = guiaVals(g.key);
    const excl = (x) => x === "nose";                    // "No sé" no se combina con otras
    if (sel.includes(v)) sel = sel.filter((x) => x !== v);
    else if (excl(v)) sel = [v];
    else { sel = sel.filter((x) => !excl(x)); if (sel.length < g.multi) sel.push(v); else return toast(`Podés elegir hasta ${g.multi}.`); }
    guiaAns[g.key] = sel;
    $("#guia-body").querySelectorAll("[data-guia-val]").forEach((b) => b.setAttribute("aria-pressed", sel.includes(b.dataset.guiaVal)));
    $("#guia-body [data-guia-next]").disabled = !sel.length;
    return;
  }
  if (e.target.closest("[data-guia-next]")) { guiaStep++; renderGuia(); return; }
  if (e.target.closest("[data-guia-back]")) { guiaStep = Math.max(0, guiaStep - 1); renderGuia(); return; }
  if (e.target.closest("[data-guia-restart]")) { guiaStep = 0; guiaAns = {}; renderGuia(); return; }
  const ver = e.target.closest("[data-guia-ver]");
  if (ver) {
    const f = guiaFilters[+ver.dataset.guiaVer] || {};
    state.filters = { q: "", cat: "", mod: "", pub: "", fmt: "", loc: "", obra: "", extra: "", hor: "", ...f };
    $("#input-search").value = state.filters.q; $("#btn-clear-search").hidden = !state.filters.q;
    $("#f-categoria").value = state.filters.cat; $("#f-modalidad").value = state.filters.mod;
    $("#f-publico").value = state.filters.pub; $("#f-formato").value = state.filters.fmt;
    $("#f-localidad").value = ""; $("#f-obra").value = ""; $("#f-extra").value = ""; $("#f-horario").value = "";
    closeDialog($("#dlg-guia"));
    render();
    setTimeout(() => $("#resultados").scrollIntoView({ behavior: "smooth", block: "start" }), 250);
  }
});
document.addEventListener("click", (e) => {
  if (!e.target.closest("[data-guia]")) return;
  guiaStep = 0; guiaAns = {}; renderGuia(); openDialog($("#dlg-guia"));
});

// ------------------------------------------------------------
// Instalación (PWA)
// ------------------------------------------------------------
let deferredInstall = null;
const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferredInstall = e; $("#btn-install").hidden = false; });
window.addEventListener("appinstalled", () => { $("#btn-install").hidden = true; deferredInstall = null; toast("¡Red Ariadna quedó instalada!"); });
if (isIOS && !isStandalone()) $("#btn-install").hidden = false;
$("#btn-install").addEventListener("click", async () => {
  if (deferredInstall) {
    deferredInstall.prompt();
    await deferredInstall.userChoice.catch(() => null);
    deferredInstall = null; $("#btn-install").hidden = true;
  } else openDialog($("#dlg-ios"));
});

let updateRequested = false;
function registerSW() {
  if (!("serviceWorker" in navigator) || location.protocol === "file:") return;
  navigator.serviceWorker.register("sw.js").then((reg) => {
    const ask = (w) => toast("Hay una versión nueva de Red Ariadna.", { action: { label: "Actualizar", run: () => { updateRequested = true; w.postMessage("skip-waiting"); } }, timeout: 0 });
    if (reg.waiting && navigator.serviceWorker.controller) ask(reg.waiting);
    reg.addEventListener("updatefound", () => {
      const w = reg.installing;
      w?.addEventListener("statechange", () => { if (w.state === "installed" && navigator.serviceWorker.controller) ask(w); });
    });
  }).catch((e) => console.warn("SW:", e));
  // Recarga sólo si la persona eligió "Actualizar" (no en la primera instalación)
  let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (updateRequested && !reloaded) { reloaded = true; location.reload(); } });
}

window.addEventListener("online", () => { $("#offline-note").hidden = true; loadProfesionales(); });
window.addEventListener("offline", () => { $("#offline-note").hidden = false; });

// Hilo bajo los títulos de sección: se dibuja una sola vez al entrar en pantalla
(() => {
  const titles = document.querySelectorAll(".section-title");
  if (!titles.length || !("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
  }), { threshold: .6 });
  titles.forEach((t) => { t.classList.add("thread-title"); io.observe(t); });
})();

// ------------------------------------------------------------
// Animación de inicio (Red Ariadna): ver el bloque #intro en index.html
// ------------------------------------------------------------
const introStart = performance.now();
let introSkip = false, introTimer = 0, introRun = null;
function skipIntro() { introSkip = true; if (introRun) { clearTimeout(introTimer); introRun(); } else hideIntro(); }
{
  const intro = $("#intro");
  if (intro) {
    intro.addEventListener("pointerdown", skipIntro);              // tocar en cualquier lado saltea
    intro.querySelector(".intro__skip")?.addEventListener("click", skipIntro);
    addEventListener("keydown", (e) => { if ($("#intro") && (e.key === "Escape" || e.key === "Enter" || e.key === " ")) skipIntro(); });
    addEventListener("wheel", () => $("#intro") && skipIntro(), { passive: true, once: true });
  }
}
function hideIntro() {
  const intro = $("#intro"); if (!intro || introRun) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const min = introSkip ? 0 : +intro.dataset.total || 0;
  introRun = () => {
    if (intro.dataset.leaving) return;
    intro.dataset.leaving = "1";
    document.documentElement.classList.add("intro-reveal");
    const scene = intro.querySelector(".intro__scene");
    const logo = intro.querySelector(".intro__logo rect");
    const target = document.querySelector(".site-header .brand__mark");
    const r1 = logo?.getBoundingClientRect(), r2 = target?.getBoundingClientRect(), rs = scene?.getBoundingClientRect();
    const canFly = !reduced && r1 && r2 && rs && r1.width > 0 && r2.width > 0 && r2.bottom > 0;
    const finish = () => { if (target) target.style.visibility = ""; intro.remove(); document.documentElement.classList.remove("intro-on"); };
    if (!canFly) { intro.classList.add("is-done"); setTimeout(finish, 550); return; }
    // FLIP: la escena entera se mueve y escala para que el isotipo caiga justo sobre el del encabezado
    target.style.visibility = "hidden";
    intro.classList.add("is-leaving");
    const k = r2.width / r1.width;
    const tx = r2.left - rs.left - k * (r1.left - rs.left), ty = r2.top - rs.top - k * (r1.top - rs.top);
    const anim = scene.animate(
      [{ transform: "none" }, { transform: `translate(${tx}px, ${ty}px) scale(${k})` }],
      { duration: 900, easing: "cubic-bezier(.65,0,.25,1)", fill: "forwards" }
    );
    anim.onfinish = finish;
    setTimeout(() => { if (intro.isConnected) finish(); }, 1400);
  };
  introTimer = setTimeout(introRun, Math.max(0, min - (performance.now() - introStart)));
}
setTimeout(hideIntro, 7500); // nunca retiene más de ~7,5 s aunque la carga demore

// ------------------------------------------------------------
// Inicio
// ------------------------------------------------------------
$("#year").textContent = new Date().getFullYear();
populateCategorias();
readUrlFilters();
updateSavedCount();
loadProfesionales().then(() => {
  const id = new URLSearchParams(location.search).get("id");
  const params = new URLSearchParams(location.search);
  if (params.get("vista") === "mapa") setView("map");
  if (id) {
    if (findProf(id)) {
      openFicha(id, { replace: true });
      if (params.get("reportar")) { $("#form-report").reset(); $("#report-id").value = id; openDialog($("#dlg-report")); }
    } else history.replaceState({}, "", location.pathname);
  }
  state.urlReady = true;
  // Links directos desde otras páginas: /?pro=1 (crear ficha) y /?guia=1 (guía de orientación)
  if (params.get("pro") === "1" || params.get("guia") === "1") {
    const want = params.get("pro") === "1" ? "pro" : "guia";
    params.delete("pro"); params.delete("guia");
    history.replaceState(history.state, "", location.pathname + (params.toString() ? "?" + params : "") + location.hash);
    if (want === "pro") openPanel(); else document.querySelector("[data-guia]")?.click();
  }
  // Restaurar la sesión del profesional en segundo plano (sin frenar la carga),
  // sólo si en este dispositivo hubo una sesión. Si no, Auth se carga al tocar "Soy profesional".
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1200));
  haySesionGuardada().then((si) => { if (si) idle(() => getAuthApi().catch(() => {})); });
});
registerSW();

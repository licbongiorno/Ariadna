// ============================================================
// Utilidades puras (sin DOM ni Firebase) — fáciles de testear
// ============================================================
import { CATEGORIAS, LOCALIDADES, DESTACADOS } from "./config.js";
import { OBRAS } from "./obras.js";

/** Escapa texto para insertarlo en HTML (contenido y atributos). */
export function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** Texto plano: quita los ** y * de formato (para descripciones, Google y vistas previas). */
export function plainText(value) {
  return String(value ?? "").replace(/\*\*(.+?)\*\*/g, "$1").replace(/(^|[\s(])\*([^*\n]+)\*/g, "$1$2").replace(/^\s*[-•]\s+/gm, "");
}

/**
 * "Sobre mí" con formato simple y seguro: **negrita**, *cursiva*, párrafos
 * (línea en blanco) y listas (líneas que empiezan con "-" o "•"). Todo se escapa primero.
 */
export function richText(value) {
  const inline = (t) => esc(t)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[\s(])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  return String(value ?? "").replace(/\r/g, "").trim().split(/\n\s*\n/).map((block) => {
    const lines = block.split("\n").filter((l) => l.trim());
    if (lines.length && lines.every((l) => /^\s*[-•]\s+/.test(l))) {
      return `<ul>${lines.map((l) => `<li>${inline(l.replace(/^\s*[-•]\s+/, ""))}</li>`).join("")}</ul>`;
    }
    return `<p>${lines.map(inline).join("<br>")}</p>`;
  }).join("");
}

/** Minúsculas sin tildes, para búsquedas. */
export function fold(str) {
  return String(str ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/**
 * Normaliza un número argentino al formato que exige wa.me: 549 + característica + número
 * (sin 0 ni 15). Ej: "3547 15 123456" -> "5493547123456". Acepta números extranjeros con "+".
 * Devuelve "" si no puede armar un número válido.
 */
export function normalizeWhatsApp(raw) {
  const original = String(raw ?? "").trim();
  let d = original.replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("00")) d = d.slice(2);
  if (/^549\d{10}$/.test(d)) return d;
  const extranjero = original.startsWith("+") && !d.startsWith("54");
  if (extranjero) return d.length >= 8 && d.length <= 15 ? d : "";
  if (d.startsWith("54")) { d = d.slice(2); if (d.startsWith("9")) d = d.slice(1); }
  if (d.startsWith("0")) d = d.slice(1);
  if (d.length === 12) {
    for (const L of [4, 3, 2]) {
      if (d.substr(L, 2) === "15") { d = d.slice(0, L) + d.slice(L + 2); break; }
    }
  }
  return d.length === 10 ? "549" + d : "";
}

/** "5493547123456" -> "+54 9 3547 12-3456" (aprox., para mostrar). */
export function formatWhatsApp(n) {
  if (!n) return "";
  const m = /^549(\d{10})$/.exec(n);
  if (!m) return "+" + n;
  const r = m[1];
  // Características comunes de 4 dígitos en Córdoba (35xx) y 3 dígitos (351)
  const L = r.startsWith("11") ? 2 : r.startsWith("351") || r.startsWith("341") || r.startsWith("261") || r.startsWith("221") ? 3 : 4;
  const area = r.slice(0, L), num = r.slice(L);
  return `+54 9 ${area} ${num.slice(0, num.length - 4)}-${num.slice(-4)}`;
}

// Títulos y siglas que no son parte del nombre ("Lic. María" → "María").
const TITULOS = new Set(["lic", "licenciado", "licenciada", "lcda", "lcdo", "dr", "dra", "doctor", "doctora", "mg", "mgter", "mgtr",
  "magister", "magíster", "prof", "profesor", "profesora", "psic", "psicologo", "psicóloga", "psicologa", "psicólogo", "ps", "psp",
  "at", "to", "fono", "flga", "flgo", "esp", "sr", "sra", "srta"]);

/** Primer nombre de pila, sin títulos y con mayúscula inicial: "LIC. NICOLÁS RAÚL" → "Nicolás". */
export function primerNombre(nombre = "") {
  for (const raw of String(nombre).trim().split(/\s+/)) {
    const limpio = raw.replace(/[^\p{L}'-]/gu, "");
    if (raw.includes(".") || limpio.length < 2 || TITULOS.has(limpio.toLowerCase())) continue;
    return limpio.charAt(0).toLocaleUpperCase("es") + limpio.slice(1).toLocaleLowerCase("es");
  }
  return "";
}

export function whatsappLink(numero, { nombreProf = "", nombrePaciente = "", mensaje = "" } = {}) {
  const n = normalizeWhatsApp(numero);
  if (!n) return "";
  const pila = primerNombre(nombreProf);
  const saludo = pila ? `Hola ${pila}` : "Hola";
  const yo = nombrePaciente ? `, soy ${nombrePaciente}` : "";
  const cuerpo = mensaje?.trim() || "Te escribo desde Red Ariadna (Salud Mental Paravachasca). Quería consultar por un turno.";
  return `https://wa.me/${n}?text=${encodeURIComponent(`${saludo}${yo}. ${cuerpo}`)}`;
}

/** Link de WhatsApp con un texto ya armado (el que la persona revisó o editó). */
export function whatsappTextLink(numero, texto) {
  const n = normalizeWhatsApp(numero);
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(String(texto ?? "").trim())}` : "";
}

export const MSG_PARA = [
  ["yo", "Para mí", ""],
  ["hijo", "Para mi hijo o hija", "para mi hijo/a"],
  ["pareja", "Terapia de pareja", "para una terapia de pareja"],
  ["familiar", "Para un familiar", "para un familiar"]
];
export const MSG_HORARIO = [["", "Me da igual"], ["manana", "Mañana"], ["tarde", "Tarde"], ["noche", "Noche"]];

/**
 * Primer mensaje para un profesional, armado con lo que la persona eligió.
 * Todo es opcional: sin datos queda "Hola X. Te escribo desde Red Ariadna… Quería consultar por un turno."
 */
export function armarMensaje({ nombreProf = "", nombrePaciente = "", para = "yo", motivo = "", modalidad = "", obra = "", horario = "" } = {}) {
  const pila = primerNombre(nombreProf);
  const yo = String(nombrePaciente).trim();
  const partes = [`Hola${pila ? " " + pila : ""}${yo ? `, soy ${yo}` : ""}.`, "Te escribo desde Red Ariadna (Salud Mental Paravachasca)."];
  const quien = MSG_PARA.find(([k]) => k === para)?.[2] || "";
  const mot = String(motivo).trim().replace(/[.\s]+$/, "");
  partes.push(`Quería consultar por un turno${quien ? " " + quien : ""}${mot ? `, por ${mot.charAt(0).toLocaleLowerCase("es") + mot.slice(1)}` : ""}.`);
  const mod = { presencial: "Preferiría atención presencial.", online: "Preferiría atención online.", domicilio: "Necesitaría atención a domicilio." }[modalidad];
  if (mod) partes.push(mod);
  if (obra === "Particular") partes.push("Sería de forma particular.");
  else if (obra === "Reintegro") partes.push("Necesitaría factura para pedir reintegro.");
  else if (obra) partes.push(`Tengo ${obra}, ¿la tomás?`);
  const hor = { manana: "por la mañana", tarde: "por la tarde", noche: "por la noche" }[horario];
  if (hor) partes.push(`Me quedaría mejor ${hor}.`);
  partes.push("¡Gracias!");
  return partes.join(" ");
}

/** Devuelve una URL http(s) segura o null. Bloquea javascript:, data:, etc. */
export function safeUrl(raw, kind = "web") {
  let s = String(raw ?? "").trim();
  if (!s) return null;
  if (kind === "instagram" && /^@?[\w.]{1,30}$/.test(s) && !s.includes("..")) s = "https://instagram.com/" + s.replace(/^@/, "");
  if (kind === "facebook" && /^[\w.]{3,60}$/.test(s) && !s.includes(".com")) s = "https://facebook.com/" + s;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = "https://" + s.replace(/^\/+/, "");
  try {
    const u = new URL(s);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (!u.hostname.includes(".")) return null;
    return u.href;
  } catch { return null; }
}

export function safeEmail(raw) {
  const s = String(raw ?? "").trim();
  return /^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i.test(s) ? s : null;
}

export function initials(name) {
  const parts = String(name ?? "").replace(/^(lic|dr|dra|mg|psic)\.?\s+/i, "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const AVATAR_COLORS = ["#346f5d", "#9a5638", "#2c6a8a", "#6b5b95", "#2a6052", "#8a6a2f", "#4a6560"];
export function avatarColor(seed) {
  let h = 0; for (const ch of String(seed)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

export function hash(str) {
  let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Distancia en km entre dos puntos {lat,lng}. */
export function distanceKm(a, b) {
  const R = 6371, rad = (x) => x * Math.PI / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export function debounce(fn, ms = 200) {
  let t; return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

export function splitList(str, sep = ",") {
  return String(str ?? "").split(sep).map((s) => s.trim()).filter(Boolean);
}

function toMillis(ts) {
  if (!ts) return 0;
  if (typeof ts === "number") return ts;
  if (typeof ts === "string") return Date.parse(ts) || 0;
  if (typeof ts.toMillis === "function") return ts.toMillis();
  if (typeof ts.seconds === "number") return ts.seconds * 1000;
  return 0;
}

const SINONIMOS = {
  ninos: "niños niñas infancia infantil chicos ninos",
  adolescentes: "adolescentes adolescencia jóvenes jovenes",
  adultos: "adultos adultez",
  terceraEdad: "tercera edad mayores adultos mayores vejez gerontología",
  individual: "individual",
  pareja: "pareja parejas vincular matrimonio",
  familia: "familia familiar vincular",
  grupal: "grupal grupos grupo",
  presencial: "presencial consultorio",
  online: "online virtual videollamada distancia",
  domicilio: "domicilio a domicilio",
  primeraSinCargo: "primera consulta sin cargo gratis gratuita entrevista",
  valorSocial: "valor social honorarios accesibles diferenciados económico economico",
  factura: "factura reintegro recibo",
  accesible: "accesible silla de ruedas discapacidad rampa planta baja",
  lsa: "lengua de señas lsa sordos hipoacusia"
};

/** Días desde que la ficha se guardó o se confirmó por última vez. */
export const diasSinConfirmar = (p) => p?.updatedAt ? Math.floor((Date.now() - p.updatedAt) / 864e5) : Infinity;
/** "Datos confirmados en diciembre de 2026" (sólo si fue en los últimos 4 meses). */
export function confirmadoTexto(p) {
  if (diasSinConfirmar(p) > 120) return "";
  const f = new Date(p.updatedAt).toLocaleDateString("es-AR", { month: "long", year: "numeric", timeZone: "America/Argentina/Cordoba" });
  return `Datos confirmados en ${f}`;
}

/** Datos extra que puede marcar cada profesional (clave → etiqueta). */
export const EXTRAS = [
  ["primeraSinCargo", "1ª consulta sin cargo"],
  ["valorSocial", "Valor social / honorarios accesibles"],
  ["factura", "Emite factura (reintegros)"],
  ["accesible", "Consultorio accesible"],
  ["lsa", "Lengua de señas"]
];
export const EXTRAS_KEYS = EXTRAS.map(([k]) => k);

/** Franjas horarias (se guardan dentro de "extras"; si no se marcan, se deducen del texto de horarios). */
export const FRANJAS = [
  ["manana", "Por la mañana"],
  ["tarde", "Por la tarde"],
  ["noche", "Después de las 20 h"],
  ["sabado", "Sábados"]
];
export const FRANJAS_KEYS = FRANJAS.map(([k]) => k);

/**
 * Deduce franjas de un texto libre: "Lunes a viernes de 9 a 21 hs" → mañana, tarde y noche.
 * Mañana: antes de las 13 · tarde: de 13 a 20 · noche: después de las 20 · sábados si los nombra.
 */
export function franjasDeTexto(texto) {
  const t = fold(texto);
  const out = { manana: /\bmanana/.test(t), tarde: /\b(tarde|siesta)/.test(t), noche: /\bnoche/.test(t), sabado: /\bsabado/.test(t) };
  const re = /(\d{1,2})(?:[.:,](\d{2}))?\s*(?:hs?|hrs?)?\.?\s*(?:a|al|-|hasta)\s*(\d{1,2})(?:[.:,](\d{2}))?/g;
  for (const m of t.matchAll(re)) {
    const ini = +m[1] + (+m[2] || 0) / 60, fin = +m[3] + (+m[4] || 0) / 60;
    if (ini > 23 || fin > 24 || fin <= ini) continue;
    if (ini < 13) out.manana = true;
    if (ini < 20 && fin > 13) out.tarde = true;
    if (fin > 20) out.noche = true;
  }
  return out;
}

/**
 * Convierte un documento de Firestore (formato viejo o nuevo) al modelo que usa la UI.
 * Es tolerante: los anuncios cargados con versiones anteriores siguen funcionando.
 */
function validCoords(c) {
  const lat = +c?.lat, lng = +c?.lng;
  return c && c.lat != null && c.lng != null && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}

/** Detecta una localidad conocida del valle dentro de un texto. */
export function detectLocalidad(text) {
  const t = fold(text);
  if (!t) return "";
  return [...LOCALIDADES].sort((a, b) => b.length - a.length).find((l) => t.includes(fold(l))) || "";
}

/** Distancia (km) al lugar de atención más cercano; 1e9 si no tiene ubicación. */
export function nearestKm(here, p) {
  const ds = (p.lugares || []).filter((l) => l.coords).map((l) => distanceKm(here, l.coords));
  return ds.length ? Math.min(...ds) : 1e9;
}

/** Sólo acepta links de Google Maps / Perfil de Empresa. */
export function safeGoogleMaps(v) {
  const u = safeUrl(v);
  if (!u) return "";
  try {
    const h = new URL(u).hostname.replace(/^www\./, "");
    const ok = h === "maps.app.goo.gl" || h === "goo.gl" || h === "g.page" || h === "share.google" || h === "g.co" ||
      ((/^google\.[a-z.]+$/.test(h) || /^maps\.google\.[a-z.]+$/.test(h)) && /\/maps|[?&](cid|q)=|\/search/.test(u));
    return ok ? u : "";
  } catch { return ""; }
}

/** URL de la foto (la sirve una función de Vercel con caché). */
export function fotoUrl(p, size = "") { return p.foto ? `/foto/${p.id}.jpg?v=${p.foto}${size ? "&s=" + size : ""}` : ""; }

/** Avatar: foto si la hay (si falla, quedan las iniciales). */
export function avatarHTML(p, cls = "") {
  const img = p.foto ? `<img src="${esc(fotoUrl(p))}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : "";
  return `<div class="avatar${cls ? " " + cls : ""}${p.foto ? " has-foto" : ""}" style="background:${avatarColor(p.id)}" aria-hidden="true"><span>${esc(initials(p.nombre))}</span>${img}</div>`;
}

/** Clave para comparar obras sociales: sin tildes, puntos, guiones ni espacios ("A.P.R.O.S.S." = "apross"). */
export const obraKey = (s) => fold(s).replace(/[^a-z0-9]/g, "");
const OBRA_INDEX = new Map();
for (const o of OBRAS) for (const k of [o.n, ...o.a]) OBRA_INDEX.set(obraKey(k), o.n);

/** Nombre unificado de una obra social ("apross" → "APROSS"); si no la conocemos, la deja como vino. */
export function canonObra(s) {
  const t = String(s ?? "").replace(/\s+/g, " ").trim();
  if (!t) return "";
  return OBRA_INDEX.get(obraKey(t)) || t.charAt(0).toUpperCase() + t.slice(1);
}

/** Lista sin repetidos y con nombres unificados ("Ospe / OSDE / SanCor" se separa en tres). */
export function canonObras(list) {
  const out = [], seen = new Set();
  for (const o of list.flatMap((x) => String(x ?? "").split(/\s*[,/;]\s*/))) { const c = canonObra(o); const k = obraKey(c); if (c && !seen.has(k)) { seen.add(k); out.push(c); } }
  return out;
}

/** Sugerencias para lo que se está escribiendo (primero las que empiezan igual). */
export function suggestObras(q, exclude = [], max = 8) {
  const k = obraKey(q); if (!k) return [];
  const ex = new Set(exclude.map(obraKey));
  const score = (o) => {
    const keys = [o.n, ...o.a, o.d].map(obraKey);
    if (keys.slice(0, -1).some((x) => x.startsWith(k))) return 0;
    if (keys.some((x) => x.includes(k))) return 1;
    return -1;
  };
  return OBRAS.filter((o) => !ex.has(obraKey(o.n))).map((o) => [score(o), o]).filter(([sc]) => sc >= 0)
    .sort((a, b) => a[0] - b[0]).slice(0, max).map(([, o]) => o);
}

/** "Lic. Nicolás Bongiorno" → "nicolas-bongiorno" */
export function slugify(name) {
  return fold(String(name ?? "").replace(/^(lic|dr|dra|mg|psic|prof)\.?\s+/i, ""))
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "perfil";
}

/** Link público y permanente de un perfil: /p/nombre-apellido-ID */
export function profilePath(p) { return `/p/${slugify(p.nombre)}-${p.id}`; }

export function normalizeProfesional(id, raw) {
  const r = raw || {};
  const modStr = fold(r.modalidad);
  const modalidades = r.modalidades && typeof r.modalidades === "object"
    ? { presencial: !!r.modalidades.presencial, online: !!r.modalidades.online, domicilio: !!r.modalidades.domicilio }
    : {
        presencial: modStr.includes("presencial") || modStr.includes("ambas"),
        online: modStr.includes("online") || modStr.includes("ambas"),
        domicilio: modStr.includes("domicilio")
      };
  const obras = canonObras(Array.isArray(r.obras_array) ? r.obras_array : splitList(r.obras));
  const legacyDirs = Array.isArray(r.direcciones_array) ? r.direcciones_array : splitList(r.direcciones, "\n");
  const legacyCoords = validCoords(r.coordenadas);
  let lugares = Array.isArray(r.lugares) && r.lugares.length
    ? r.lugares.slice(0, 3).map((l) => ({
        nombre: String(l?.nombre ?? "").trim(),
        direccion: String(l?.direccion ?? "").trim(),
        localidad: String(l?.localidad ?? "").trim(),
        coords: validCoords(l)
      })).filter((l) => l.direccion || l.localidad || l.coords)
    : legacyDirs.slice(0, 3).map((d, i) => ({ nombre: "", direccion: String(d).trim(), localidad: "", coords: i === 0 ? legacyCoords : null }));
  if (!lugares.length && (r.localidad || legacyCoords)) lugares = [{ nombre: "", direccion: "", localidad: String(r.localidad ?? "").trim(), coords: legacyCoords }];
  // Localidad de cada lugar: la cargada, o la que se detecte en la dirección
  for (const l of lugares) if (!l.localidad) l.localidad = detectLocalidad(l.direccion) || (lugares.length === 1 ? String(r.localidad ?? "").trim() : "");
  const localidades = [...new Set([String(r.localidad ?? "").trim(), ...lugares.map((l) => l.localidad)].filter(Boolean))];
  const localidad = localidades[0] || "";
  const direcciones = lugares.map((l) => l.direccion).filter(Boolean);
  const coords = lugares.find((l) => l.coords)?.coords || null;
  const cat = CATEGORIAS.find((c) => c.value === r.categoria);

  const p = {
    id,
    uid: r.uid || "",
    nombre: String(r.nombre ?? "").trim() || "Sin nombre",
    matricula: String(r.matricula ?? "").trim(),
    categoria: r.categoria || "Afín a la salud mental",
    categoriaLabel: (r.categoria === "Afín a la salud mental" && r.profesionAfin) ? r.profesionAfin : (cat?.short || r.categoria || "Profesional"),
    profesionAfin: r.profesionAfin || "",
    terapia: String(r.terapia ?? "").trim(),
    sintomas: String(r.sintomas ?? "").trim(),
    modalidades,
    atencion: { ninos: !!r.atencion?.ninos, adolescentes: !!r.atencion?.adolescentes, adultos: !!r.atencion?.adultos, terceraEdad: !!r.atencion?.terceraEdad },
    terapias: { individual: !!r.terapias?.individual, pareja: !!r.terapias?.pareja, familia: !!r.terapias?.familia, grupal: !!r.terapias?.grupal },
    extras: Object.fromEntries(EXTRAS_KEYS.map((k) => [k, !!r.extras?.[k]])),
    horarioMarcado: Object.fromEntries(FRANJAS_KEYS.map((k) => [k, !!r.extras?.[k]])),
    horarios: String(r.horarios ?? "").trim(),
    obras,
    precio: String(r.precio ?? "").trim(),
    whatsapp: normalizeWhatsApp(r.whatsapp),
    whatsappRaw: String(r.whatsapp ?? ""),
    email: safeEmail(r.email),
    instagram: safeUrl(r.instagram, "instagram"),
    facebook: safeUrl(r.facebook, "facebook"),
    linkedin: safeUrl(r.linkedin),
    web: safeUrl(r.web),
    localidad,
    localidades,
    lugares,
    direcciones,
    coords,
    googleMaps: safeGoogleMaps(r.googleMaps),
    foto: Number.isFinite(+r.foto) && +r.foto > 0 ? +r.foto : 0,
    aceptaNuevos: r.aceptaNuevos !== false,
    sobreMi: String(r.sobreMi ?? "").trim(),
    activo: r.activo !== false,
    verificado: r.verificado === true,
    createdAt: toMillis(r.createdAt),
    updatedAt: toMillis(r.updatedAt) || toMillis(r.createdAt)
  };

  // Franjas: las que marcó el profesional; si no marcó ninguna, las que se deducen del texto.
  p.franjas = Object.values(p.horarioMarcado).some(Boolean) ? { ...p.horarioMarcado } : franjasDeTexto(p.horarios);

  const extra = [];
  for (const [k, v] of Object.entries({ ...p.atencion, ...p.terapias, ...p.modalidades, ...p.extras })) if (v) extra.push(SINONIMOS[k] || k);
  p._haystack = fold([p.nombre, p.categoriaLabel, p.categoria, cat?.kw || "", p.terapia, p.sintomas, p.obras.join(" "),
    p.localidades.join(" "), lugares.map((l) => l.nombre).join(" "), p.direcciones.join(" "), p.sobreMi, p.precio, p.horarios, extra.join(" ")].join(" "));
  return p;
}

export function modalidadLabel(m) {
  const out = [];
  if (m.presencial) out.push("Presencial");
  if (m.online) out.push("Online");
  if (m.domicilio) out.push("A domicilio");
  return out;
}

/** Valor "modalidad" en texto, para compatibilidad con la versión anterior. */
export function modalidadLegacy(m) {
  if (m.presencial && m.online) return "Ambas";
  if (m.presencial) return "Presencial";
  if (m.online) return "Online";
  if (m.domicilio) return "A domicilio";
  return "";
}

export function edadesLabel(a) {
  return [a.ninos && "Niños/as", a.adolescentes && "Adolescentes", a.adultos && "Adultos", a.terceraEdad && "Personas mayores"].filter(Boolean);
}
export function formatosLabel(t) {
  return [t.individual && "Individual", t.pareja && "Pareja", t.familia && "Familia", t.grupal && "Grupal"].filter(Boolean);
}

/**
 * Qué tan completa está una ficha (0–100) y qué le falta, para orientar al profesional.
 * Cada consejo explica por qué importa para quien busca.
 */
export function completitud(p) {
  const soloRemoto = !p.modalidades.presencial;
  const checks = [
    [p.sobreMi.length >= 120, "Escribí una presentación de al menos 3 líneas en “Sobre mí”: es lo que más leen las personas antes de escribir."],
    [!!p.localidad, "Indicá tu localidad para aparecer en el filtro por zona."],
    [soloRemoto || !!p.coords, "Marcá tu consultorio en el mapa para aparecer en la vista Mapa y en “más cerca mío”."],
    [soloRemoto || !!p.googleMaps, "Si tenés ficha en Google Maps, pegá el link: suma confianza y reseñas."],
    [!!p.sintomas, "Sumá las temáticas que trabajás (ansiedad, duelo, TEA…): mejora mucho cómo te encuentran."],
    [p.obras.length > 0, "Indicá obras sociales o “Particular”: es de lo primero que se busca."],
    [!!p.precio, "Contá el valor de la sesión o “A convenir”: da confianza y ahorra consultas."],
    [!!p.horarios, "Agregá días y horarios de atención."],
    [!!(p.instagram || p.web || p.linkedin || p.facebook || p.email), "Sumá una red, web o email para quienes quieran conocerte más."]
  ];
  const ok = checks.filter(([v]) => v).length;
  return { pct: Math.round((ok / checks.length) * 100), tips: checks.filter(([v]) => !v).map(([, t]) => t) };
}

/** Filtra según búsqueda libre (todas las palabras deben aparecer) y filtros. */
export function filterProfesionales(list, f) {
  const tokens = fold(f.q).split(/\s+/).filter((t) => t.length > 1 || /\d/.test(t));
  return list.filter((p) => {
    if (!p.activo) return false;
    if (f.cat && p.categoria !== f.cat) return false;
    if (f.mod && !p.modalidades[f.mod]) return false;
    if (f.pub && !p.atencion[f.pub]) return false;
    if (f.fmt && !p.terapias[f.fmt]) return false;
    if (f.loc && !p.localidades.some((l) => fold(l) === fold(f.loc))) return false;
    if (f.obra && !p.obras.some((o) => obraKey(o) === obraKey(f.obra))) return false;
    if (f.extra === "turnos") { if (!p.aceptaNuevos) return false; }
    else if (f.extra && !p.extras[f.extra]) return false;
    if (f.hor && !p.franjas?.[f.hor]) return false;
    return tokens.every((t) => p._haystack.includes(t));
  });
}

export function sortProfesionales(list, mode, opts = {}) {
  // Quienes no toman pacientes nuevos van al final (siguen visibles).
  const sorted = sortBase(list, mode, opts);
  const out = mode === "az" ? sorted : [...sorted.filter((p) => p.aceptaNuevos !== false), ...sorted.filter((p) => p.aceptaNuevos === false)];
  // En el orden por defecto (aleatorio), las fichas destacadas van primero.
  if (mode !== "random" && mode) return out;
  return [...out.filter((p) => DESTACADOS.includes(p.id)), ...out.filter((p) => !DESTACADOS.includes(p.id))];
}

function sortBase(list, mode, { seed = 1, here = null } = {}) {
  const arr = [...list];
  if (mode === "az") return arr.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  if (mode === "recent") return arr.sort((a, b) => b.createdAt - a.createdAt);
  if (mode === "near" && here) {
    return arr.sort((a, b) => nearestKm(here, a) - nearestKm(here, b));
  }
  // Aleatorio pero estable durante la visita: nadie queda siempre último por su apellido.
  return arr.sort((a, b) => hash(a.id + seed) - hash(b.id + seed));
}

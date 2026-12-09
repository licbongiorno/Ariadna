// ============================================================
// Utilidades puras (sin DOM ni Firebase) — fáciles de testear
// ============================================================
import { CATEGORIAS, LOCALIDADES } from "./config.js";

/** Escapa texto para insertarlo en HTML (contenido y atributos). */
export function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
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

export function whatsappLink(numero, { nombreProf = "", nombrePaciente = "", mensaje = "" } = {}) {
  const n = normalizeWhatsApp(numero);
  if (!n) return "";
  const saludo = nombreProf ? `Hola ${nombreProf.split(" ")[0]}` : "Hola";
  const yo = nombrePaciente ? `, soy ${nombrePaciente}` : "";
  const cuerpo = mensaje?.trim() || "Te escribo desde Ariadna (Red de Salud Mental Paravachasca). Quería consultar por un turno.";
  return `https://wa.me/${n}?text=${encodeURIComponent(`${saludo}${yo}. ${cuerpo}`)}`;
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

const AVATAR_COLORS = ["#3b7d69", "#b86f4f", "#2c6a8a", "#6b5b95", "#2a6052", "#8a6a2f", "#4a6560"];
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
  domicilio: "domicilio a domicilio"
};

/**
 * Convierte un documento de Firestore (formato viejo o nuevo) al modelo que usa la UI.
 * Es tolerante: los anuncios cargados con versiones anteriores siguen funcionando.
 */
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
  const obras = Array.isArray(r.obras_array) ? r.obras_array : splitList(r.obras);
  const direcciones = Array.isArray(r.direcciones_array) ? r.direcciones_array : splitList(r.direcciones, "\n");
  let localidad = String(r.localidad ?? "").trim();
  if (!localidad) {
    const dirs = fold(direcciones.join(" "));
    localidad = [...LOCALIDADES].sort((a, b) => b.length - a.length).find((l) => dirs.includes(fold(l))) || "";
  }
  const coords = r.coordenadas && Number.isFinite(+r.coordenadas.lat) && Number.isFinite(+r.coordenadas.lng)
    ? { lat: +r.coordenadas.lat, lng: +r.coordenadas.lng } : null;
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
    direcciones,
    coords,
    sobreMi: String(r.sobreMi ?? "").trim(),
    activo: r.activo !== false,
    verificado: r.verificado === true,
    createdAt: toMillis(r.createdAt),
    updatedAt: toMillis(r.updatedAt) || toMillis(r.createdAt)
  };

  const extra = [];
  for (const [k, v] of Object.entries({ ...p.atencion, ...p.terapias, ...p.modalidades })) if (v) extra.push(SINONIMOS[k] || k);
  p._haystack = fold([p.nombre, p.categoriaLabel, p.categoria, p.terapia, p.sintomas, p.obras.join(" "),
    p.localidad, p.direcciones.join(" "), p.sobreMi, p.precio, extra.join(" ")].join(" "));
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

/** Filtra según búsqueda libre (todas las palabras deben aparecer) y filtros. */
export function filterProfesionales(list, f) {
  const tokens = fold(f.q).split(/\s+/).filter((t) => t.length > 1 || /\d/.test(t));
  return list.filter((p) => {
    if (!p.activo) return false;
    if (f.cat && p.categoria !== f.cat) return false;
    if (f.mod && !p.modalidades[f.mod]) return false;
    if (f.pub && !p.atencion[f.pub]) return false;
    if (f.fmt && !p.terapias[f.fmt]) return false;
    if (f.loc && fold(p.localidad) !== fold(f.loc)) return false;
    return tokens.every((t) => p._haystack.includes(t));
  });
}

export function sortProfesionales(list, mode, { seed = 1, here = null } = {}) {
  const arr = [...list];
  if (mode === "az") return arr.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  if (mode === "recent") return arr.sort((a, b) => b.createdAt - a.createdAt);
  if (mode === "near" && here) {
    return arr.sort((a, b) => (a.coords ? distanceKm(here, a.coords) : 1e9) - (b.coords ? distanceKm(here, b.coords) : 1e9));
  }
  // Aleatorio pero estable durante la visita: nadie queda siempre último por su apellido.
  return arr.sort((a, b) => hash(a.id + seed) - hash(b.id + seed));
}

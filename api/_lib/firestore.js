// Lectura pública de Firestore por REST (las reglas permiten leer "profesionales" sin sesión).
import { firebaseConfig } from "../../js/config.js";
import { normalizeProfesional } from "../../js/utils.js";

const BASE = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents`;

function decode(v) {
  if (!v || typeof v !== "object") return null;
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return Number(v.doubleValue);
  if ("booleanValue" in v) return v.booleanValue;
  if ("nullValue" in v) return null;
  if ("timestampValue" in v) return v.timestampValue;
  if ("geoPointValue" in v) return { lat: v.geoPointValue.latitude, lng: v.geoPointValue.longitude };
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(decode);
  if ("mapValue" in v) return decodeFields(v.mapValue.fields || {});
  return null;
}
const decodeFields = (f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, decode(v)]));
const toProf = (doc) => normalizeProfesional(doc.name.split("/").pop(), decodeFields(doc.fields || {}));

export async function getProfesional(id) {
  if (!/^[A-Za-z0-9]{10,40}$/.test(id)) return null;
  const res = await fetch(`${BASE}/profesionales/${id}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("firestore " + res.status);
  return toProf(await res.json());
}

export async function getFoto(id) {
  if (!/^[A-Za-z0-9]{10,40}$/.test(id)) return "";
  const res = await fetch(`${BASE}/fotos/${id}`);
  if (!res.ok) return "";
  const d = await res.json();
  return d.fields?.data?.stringValue || "";
}

export async function listProfesionales() {
  const out = [];
  let token = "";
  for (let i = 0; i < 20; i++) {
    const res = await fetch(`${BASE}/profesionales?pageSize=300${token ? "&pageToken=" + encodeURIComponent(token) : ""}`);
    if (!res.ok) throw new Error("firestore " + res.status);
    const data = await res.json();
    (data.documents || []).forEach((d) => out.push(toProf(d)));
    token = data.nextPageToken;
    if (!token) break;
  }
  return out;
}

export const SITE = "https://ariadna-delta.vercel.app";

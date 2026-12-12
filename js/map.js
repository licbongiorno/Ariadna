// ============================================================
// Leaflet bajo demanda: sólo se descarga si alguien abre un mapa.
// ============================================================
import { MAP_CENTER, MAP_ZOOM } from "./config.js";

let leafletPromise = null;

export function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  if (leafletPromise) return leafletPromise;
  leafletPromise = new Promise((resolve, reject) => {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    css.integrity = "sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=";
    css.crossOrigin = "";
    document.head.appendChild(css);
    const js = document.createElement("script");
    js.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    js.integrity = "sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=";
    js.crossOrigin = "";
    js.onload = () => resolve(window.L);
    js.onerror = () => { leafletPromise = null; reject(new Error("No se pudo cargar el mapa")); };
    document.head.appendChild(js);
  });
  return leafletPromise;
}

export function createMap(L, el, { center = MAP_CENTER, zoom = MAP_ZOOM } = {}) {
  const map = L.map(el, { scrollWheelZoom: false, tap: true }).setView(center, zoom);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
  }).addTo(map);
  map.on("focus", () => map.scrollWheelZoom.enable());
  map.on("blur", () => map.scrollWheelZoom.disable());
  return map;
}

export function terracottaIcon(L) {
  return L.divIcon({
    className: "pin-node",
    iconSize: [30, 40],
    iconAnchor: [15, 38],
    popupAnchor: [0, -34],
    html: '<svg width="30" height="40" viewBox="0 0 30 40" aria-hidden="true"><path d="M15 39s13-13.3 13-23A13 13 0 0 0 2 16c0 9.7 13 23 13 23Z" fill="#b86f4f" stroke="#fff" stroke-width="2"/><circle cx="15" cy="16" r="5" fill="#fff"/></svg>'
  });
}

/** Geocodificación con Nominatim (OpenStreetMap), acotada al valle. Uso puntual. */
export async function geocode(direccion, localidad = "") {
  const q = [direccion, localidad, "Córdoba", "Argentina"].filter(Boolean).join(", ");
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.search = new URLSearchParams({ format: "json", q, limit: "1", countrycodes: "ar", viewbox: "-64.9,-31.3,-64.1,-32.0", "accept-language": "es" });
  try {
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.[0]) return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
  } catch { /* sin conexión o servicio caído */ }
  return null;
}

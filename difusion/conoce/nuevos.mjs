// Lista los profesionales activos que todavía no se presentaron en "Conocé a la red".
// Uso: node difusion/conoce/nuevos.mjs <carpeta-salida>
// Deja en <carpeta-salida>/nuevos.json sus datos (sin email ni uid) y baja sus fotos a <carpeta-salida>/fotos/.
import { listProfesionales } from "../../api/_lib/firestore.js";
import fs from "fs"; import path from "path";
const out = process.argv[2]; if (!out) { console.error("Falta la carpeta de salida"); process.exit(1); }
const ya = new Set(JSON.parse(fs.readFileSync(new URL("./presentados.json", import.meta.url))).map(p => p.id));
const ps = (await listProfesionales()).filter(p => p.activo && !ya.has(p.id));
fs.mkdirSync(path.join(out, "fotos"), { recursive: true });
const limpio = [];
for (const p of ps) {
  const { _haystack, coords, uid, email, ...r } = p;
  if (p.foto) {
    try { const res = await fetch(`https://www.redariadna.com.ar/foto/${p.id}.jpg?v=${p.foto}`); if (res.ok) { fs.writeFileSync(path.join(out, "fotos", p.id + ".jpg"), Buffer.from(await res.arrayBuffer())); r.fotoLocal = path.join(out, "fotos", p.id + ".jpg"); } } catch {}
  }
  limpio.push(r);
}
fs.writeFileSync(path.join(out, "nuevos.json"), JSON.stringify(limpio, null, 1));
console.log(`${limpio.length} profesional(es) nuevo(s) sin presentar`);
for (const p of limpio) console.log(`- ${p.nombre} | ${p.categoria} | id ${p.id} | alta ${p.createdAt ? new Date(p.createdAt).toISOString().slice(0,10) : "?"}`);

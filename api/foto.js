// GET /foto/<id>.jpg?v=<versión> → foto de perfil guardada en Firestore (colección "fotos")
import { getFoto } from "./_lib/firestore.js";

export default async function handler(req, res) {
  const id = String(req.query?.file || "").replace(/\.(jpe?g|webp|png)$/i, "");
  const dataUrl = /^[A-Za-z0-9]{10,40}$/.test(id) ? await getFoto(id).catch(() => "") : "";
  const m = /^data:(image\/(?:jpeg|webp|png));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl || "");
  if (!m) { res.statusCode = 404; res.setHeader("Cache-Control", "public, s-maxage=60"); return res.end("sin foto"); }
  res.setHeader("Content-Type", m[1]);
  // Con ?v= la URL cambia en cada foto nueva: se puede guardar "para siempre".
  res.setHeader("Cache-Control", req.query?.v ? "public, max-age=31536000, immutable" : "public, max-age=300, s-maxage=3600");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.end(Buffer.from(m[2], "base64"));
}

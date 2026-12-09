// GET /p/<nombre>-<id>  →  página pública del perfil (indexable por Google)
import { getProfesional } from "./_lib/firestore.js";
import { renderProfile, renderNotFound } from "./_lib/render.js";
import { MARK_SYMBOL } from "./_lib/mark.js";
import { profilePath } from "../js/utils.js";

export default async function handler(req, res) {
  const raw = String(req.query?.path || "").replace(/\/+$/, "");
  const id = (raw.match(/([A-Za-z0-9]{10,40})$/) || [])[1];
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  let p = null;
  try { p = id ? await getProfesional(id) : null; }
  catch (e) {
    console.error(e);
    res.setHeader("Cache-Control", "no-store");
    res.statusCode = 503;
    return res.end(renderNotFound(MARK_SYMBOL));
  }
  if (!p || !p.activo) {
    res.setHeader("Cache-Control", "public, s-maxage=60");
    res.statusCode = 404;
    return res.end(renderNotFound(MARK_SYMBOL, { paused: !!p }));
  }
  const canonical = profilePath(p);
  if ("/p/" + raw !== canonical) {
    res.statusCode = 301;
    res.setHeader("Location", canonical);
    res.setHeader("Cache-Control", "public, s-maxage=300");
    return res.end();
  }
  // Caché en el borde: 5 min fresco, hasta 1 día mientras se actualiza en segundo plano.
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=300, stale-while-revalidate=86400");
  res.statusCode = 200;
  res.end(renderProfile(p, MARK_SYMBOL));
}

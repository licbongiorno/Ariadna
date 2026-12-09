// GET /psicologos, /psicologos/alta-gracia, /salud-mental/online … → listado indexable por Google
import { listProfesionales } from "./_lib/firestore.js";
import { renderListado } from "./_lib/listado.js";
import { renderNotFound } from "./_lib/render.js";
import { MARK_SYMBOL } from "./_lib/mark.js";
import { profesionBySlug, zonaBySlug } from "../js/seo.js";

export default async function handler(req, res) {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  const prof = profesionBySlug(String(req.query?.prof || ""));
  const zonaSlug = String(req.query?.zona || "").replace(/\/+$/, "");
  const zona = zonaSlug ? zonaBySlug(zonaSlug) : null;
  if (!prof || (zonaSlug && !zona)) {
    res.statusCode = 404;
    res.setHeader("Cache-Control", "public, s-maxage=300");
    return res.end(renderNotFound(MARK_SYMBOL, { page: true }));
  }
  let profs;
  try { profs = await listProfesionales(); }
  catch (e) {
    console.error(e);
    res.statusCode = 503;
    res.setHeader("Cache-Control", "no-store");
    return res.end(renderNotFound(MARK_SYMBOL, { page: true }));
  }
  res.statusCode = 200;
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=600, stale-while-revalidate=86400");
  res.end(renderListado(profs, prof, zona, MARK_SYMBOL));
}

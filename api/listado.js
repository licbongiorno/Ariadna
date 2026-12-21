// GET /psicologos, /psicologos/alta-gracia, /salud-mental/online … → listado indexable por Google
// GET /tema/duelo[/zona], /obra-social/apross[/zona], /temas y /obra-social → por temática y por cobertura
// GET /valor-social[/zona], /consultorio-accesible[/zona]… → por condición de acceso
import { listProfesionales } from "./_lib/firestore.js";
import { renderListado, renderColeccion, renderIndice } from "./_lib/listado.js";
import { renderNotFound } from "./_lib/render.js";
import { MARK_SYMBOL } from "./_lib/mark.js";
import { profesionBySlug, zonaBySlug, temaBySlug, coberturaBySlug, accesoBySlug } from "../js/seo.js";

export default async function handler(req, res) {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  const tipo = String(req.query?.tipo || "");
  const slug = String(req.query?.[tipo ? "slug" : "prof"] || "").replace(/\/+$/, "");
  const zonaSlug = String(req.query?.zona || "").replace(/\/+$/, "");
  const zona = zonaSlug ? zonaBySlug(zonaSlug) : null;
  const notFound = () => {
    res.statusCode = 404;
    res.setHeader("Cache-Control", "public, s-maxage=300");
    return res.end(renderNotFound(MARK_SYMBOL, { page: true }));
  };
  if (zonaSlug && !zona) return notFound();
  if (!tipo && !profesionBySlug(slug)) return notFound();
  if (tipo === "tema" && slug && !temaBySlug(slug)) return notFound();
  if (tipo && !["tema", "obra", "acceso"].includes(tipo)) return notFound();
  if (tipo === "acceso" && !accesoBySlug(slug)) return notFound();

  let profs;
  try { profs = await listProfesionales(); }
  catch (e) {
    console.error(e);
    res.statusCode = 503;
    res.setHeader("Cache-Control", "no-store");
    return res.end(renderNotFound(MARK_SYMBOL, { page: true }));
  }

  let html;
  if (!tipo) html = renderListado(profs, profesionBySlug(slug), zona, MARK_SYMBOL);
  else if (!slug) html = renderIndice(profs, tipo, MARK_SYMBOL);
  else {
    const item = tipo === "tema" ? temaBySlug(slug) : tipo === "acceso" ? accesoBySlug(slug) : coberturaBySlug(profs, slug);
    if (!item) return notFound();
    html = renderColeccion(profs, tipo, item, zona, MARK_SYMBOL);
  }
  res.statusCode = 200;
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=600, stale-while-revalidate=86400");
  res.end(html);
}

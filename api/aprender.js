// GET /aprender y /aprender/<tema> → contenidos educativos (enseñanza por indagación)
import { renderAprenderIndex, renderArticulo } from "./_lib/aprender.js";
import { renderNotFound } from "./_lib/render.js";
import { MARK_SYMBOL } from "./_lib/mark.js";
import { articuloBySlug } from "../js/aprender.js";

export default function handler(req, res) {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  const slug = String(req.query?.slug || "").replace(/\/+$/, "");
  if (!slug) {
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400");
    return res.end(renderAprenderIndex(MARK_SYMBOL));
  }
  const a = articuloBySlug(slug);
  if (!a) { res.statusCode = 404; res.setHeader("Cache-Control", "public, s-maxage=300"); return res.end(renderNotFound(MARK_SYMBOL, { page: true })); }
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400");
  res.end(renderArticulo(a, MARK_SYMBOL));
}

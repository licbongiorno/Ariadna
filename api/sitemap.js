// GET /sitemap.xml → inicio, perfiles, páginas por profesión/zona y páginas informativas
import { ARTICULOS } from "../js/aprender.js";
import { listProfesionales, SITE } from "./_lib/firestore.js";
import { profilePath } from "../js/utils.js";
import { combinaciones, listadoPath, colecciones } from "../js/seo.js";

const x = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

export default async function handler(req, res) {
  let profs = [];
  try { profs = (await listProfesionales()).filter((p) => p.activo); } catch (e) { console.error(e); }
  const urls = [
    `<url><loc>${SITE}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>`,
    ...profs.map((p) => `<url><loc>${x(SITE + profilePath(p))}</loc>${p.updatedAt ? `<lastmod>${new Date(p.updatedAt).toISOString().slice(0, 10)}</lastmod>` : ""}<changefreq>weekly</changefreq><priority>0.8</priority></url>`),
    ...combinaciones(profs).map(({ prof, zona }) => `<url><loc>${x(SITE + listadoPath(prof.slug, zona?.slug))}</loc><changefreq>weekly</changefreq><priority>${zona ? "0.7" : "0.8"}</priority></url>`),
    `<url><loc>${SITE}/temas</loc><changefreq>weekly</changefreq><priority>0.7</priority></url>`,
    `<url><loc>${SITE}/obra-social</loc><changefreq>weekly</changefreq><priority>0.7</priority></url>`,
    ...colecciones(profs).map(({ path, zona }) => `<url><loc>${x(SITE + path)}</loc><changefreq>weekly</changefreq><priority>${zona ? "0.6" : "0.7"}</priority></url>`),
    `<url><loc>${SITE}/sumate</loc><changefreq>monthly</changefreq><priority>0.5</priority></url>`,
    `<url><loc>${SITE}/recursos</loc><changefreq>monthly</changefreq><priority>0.6</priority></url>`,
    `<url><loc>${SITE}/sobre</loc><changefreq>yearly</changefreq><priority>0.4</priority></url>`,
    `<url><loc>${SITE}/aprender</loc><changefreq>monthly</changefreq><priority>0.6</priority></url>`,
    ...ARTICULOS.map((x) => `<url><loc>${SITE}/aprender/${x.slug}</loc><changefreq>monthly</changefreq><priority>0.6</priority></url>`),
    `<url><loc>${SITE}/privacidad.html</loc><changefreq>yearly</changefreq><priority>0.3</priority></url>`
  ];
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
  res.end(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`);
}

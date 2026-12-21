// Páginas por profesión y zona: /psicologos, /psicologos/alta-gracia, /salud-mental/online…
import {
  esc, whatsappLink, modalidadLabel, edadesLabel, profilePath, avatarHTML
} from "../../js/utils.js";
import {
  ONLINE, matchListado, listadoPath, listadoTitulo, combinaciones
} from "../../js/seo.js";
import { head, header, footer, sprite } from "./render.js";
import { DESTACADOS } from "../../js/config.js";
import { SITE } from "./firestore.js";

function cardHTML(p) {
  const wa = whatsappLink(p.whatsapp, { nombreProf: p.nombre, mensaje: "Te encontré en Red Ariadna (Salud Mental Paravachasca). Quería consultar por un turno." });
  const mods = modalidadLabel(p.modalidades), edades = edadesLabel(p.atencion);
  const meta = [p.localidades.join(" · "), mods.join(" · ")].filter(Boolean).join(" — ");
  return `<li class="lst-card">
    ${avatarHTML(p, "avatar--lg")}
    <div class="lst-card__body">
      <span class="card__cat">${esc(p.categoriaLabel)}</span>
      <h3 class="lst-card__name"><a href="${esc(profilePath(p))}">${esc(p.nombre)}</a></h3>
      <p class="lst-card__meta">${p.verificado ? `<span class="badge badge--ok"><svg class="i"><use href="#i-check"/></svg>Matrícula verificada</span> ` : ""}${p.aceptaNuevos ? "" : `<span class="badge badge--full">Sin turnos por ahora</span> `}${esc(meta)}</p>
      ${p.terapia ? `<p class="lst-card__txt"><strong>Enfoque:</strong> ${esc(p.terapia)}${edades.length ? ` · <strong>Atiende:</strong> ${esc(edades.join(", ").toLowerCase())}` : ""}</p>` : ""}
      ${p.obras.length ? `<p class="lst-card__txt"><strong>Obras sociales:</strong> ${esc(p.obras.slice(0, 4).join(", "))}${p.obras.length > 4 ? "…" : ""}</p>` : ""}
      <div class="lst-card__cta">
        <a class="btn btn-outline btn-sm" href="${esc(profilePath(p))}">Ver perfil</a>
        ${wa ? `<a class="btn btn-wa btn-sm" href="${esc(wa)}" target="_blank" rel="noopener"><svg class="i" aria-hidden="true"><use href="#i-whatsapp"/></svg>WhatsApp</a>` : ""}
      </div>
    </div>
  </li>`;
}

function chips(items) {
  return items.length ? `<ul class="lst-chips">${items.map(({ href, label, n, on }) =>
    `<li><a href="${esc(href)}"${on ? ' aria-current="page" class="is-on"' : ""}>${esc(label)}${n ? ` <span>${n}</span>` : ""}</a></li>`).join("")}</ul>` : "";
}

/**
 * @param {object[]} profs  todos los profesionales (normalizados)
 * @param {object} prof     entrada de PROFESIONES
 * @param {object|null} zona entrada de ZONAS / ONLINE, o null para todo el valle
 */
export function renderListado(profs, prof, zona, markSymbol) {
  const lista = matchListado(profs, prof, zona)
    .sort((a, b) => (DESTACADOS.includes(b.id) - DESTACADOS.includes(a.id)) || (b.aceptaNuevos - a.aceptaNuevos) || (b.verificado - a.verificado) || (!!b.foto - !!a.foto) || a.nombre.localeCompare(b.nombre, "es"));
  const path = listadoPath(prof.slug, zona?.slug);
  const url = SITE + path;
  const titulo = listadoTitulo(prof, zona);
  const n = lista.length;
  const donde = !zona ? "en el Valle de Paravachasca" : zona.slug === ONLINE.slug ? "con atención online" : `en ${zona.nombre}`;
  const desc = n
    ? `${n} ${n === 1 ? prof.singular : (prof.pluralMin || prof.plural.toLowerCase())} ${donde}. Mirá enfoques, obras sociales y valores, y escribiles directo por WhatsApp. Directorio gratuito y comunitario.`
    : `Buscá ${(prof.pluralMin || prof.plural.toLowerCase())} ${donde} en Ariadna, la red de salud mental del Valle de Paravachasca.`;

  // Si no hay nadie en esa zona: sugerimos online y todo el valle.
  const alternativas = !n && zona && zona.slug !== ONLINE.slug
    ? matchListado(profs, prof, ONLINE).slice(0, 6) : [];

  // Links internos: otras zonas para esta profesión, otras profesiones para esta zona.
  const combos = combinaciones(profs);
  const otrasZonas = combos.filter((c) => c.prof.slug === prof.slug && c.zona)
    .map((c) => ({ href: listadoPath(prof.slug, c.zona.slug), label: c.zona.nombre, n: c.n, on: c.zona.slug === zona?.slug }));
  const otrasProfs = combos.filter((c) => c.prof.slug !== "salud-mental" && (zona ? c.zona?.slug === zona.slug : !c.zona))
    .map((c) => ({ href: listadoPath(c.prof.slug, zona?.slug), label: c.prof.plural, n: c.n, on: c.prof.slug === prof.slug }));

  const filtros = new URLSearchParams();
  if (prof.value) filtros.set("cat", prof.value);
  if (zona && zona.slug !== ONLINE.slug) filtros.set("localidad", zona.nombre);
  if (zona?.slug === ONLINE.slug) filtros.set("modalidad", "online");

  const crumbs = [["Inicio", "/"], [prof.plural, listadoPath(prof.slug)]];
  if (zona) crumbs.push([zona.nombre, path]);
  const ld = [
    { "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: crumbs.map(([name, href], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE + href })) },
    n ? { "@context": "https://schema.org", "@type": "ItemList", name: titulo, numberOfItems: n,
      itemListElement: lista.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: SITE + profilePath(p), name: p.nombre })) } : null
  ].filter(Boolean);

  return head({
    title: `${titulo} | Red Ariadna`, desc, url, image: `${SITE}/icons/og-image.png`, noindex: !n, type: "website",
    extra: `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`
  }) + `
<body class="perfil-page">
  ${sprite(markSymbol)}
  ${header()}
  <main class="perfil lst" id="contenido">
    <nav class="perfil__crumbs" aria-label="Ruta">${crumbs.map(([name, href], i) => i === crumbs.length - 1 ? `<span aria-current="page">${esc(name)}</span>` : `<a href="${esc(href)}">${esc(name)}</a>`).join(" › ")}</nav>
    <header class="lst__head">
      <h1 class="perfil__name">${esc(titulo)}</h1>
      <p class="lst__lead">${n
        ? `<strong>${n} ${n === 1 ? prof.singular : (prof.pluralMin || prof.plural.toLowerCase())}</strong> ${donde}. Escribiles directo por WhatsApp: sin intermediarios, sin registro y sin costo.`
        : `Todavía no hay ${(prof.pluralMin || prof.plural.toLowerCase())} ${donde} en Ariadna.`}</p>
      <p class="lst__intro">${esc(prof.intro)}</p>
      <p><a class="btn btn-primary" href="/?${esc(filtros.toString())}">Buscar con más filtros</a></p>
    </header>

    ${n ? `<h2 class="sr-only">${esc(prof.plural)}${zona ? " en " + esc(zona.nombre) : ""}</h2><ul class="lst__list">${lista.map(cardHTML).join("")}</ul>` : ""}
    ${alternativas.length ? `<h2 class="lst__h2">Con atención online</h2><ul class="lst__list">${alternativas.map(cardHTML).join("")}</ul>` : ""}

    ${prof.mas || prof.cuando ? `<section class="lst__about"><h2 class="lst__h2">${esc(prof.sobre || "Sobre la " + prof.area)}</h2>
      ${prof.mas ? `<p>${esc(prof.mas)}</p>` : ""}
      ${prof.cuando ? `<h3>¿Cuándo consultar?</h3><ul>${prof.cuando.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
      ${prof.como ? `<h3>Cómo se trabaja</h3><ul>${prof.como.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
    </section>` : ""}
    ${otrasProfs.length > 1 || (otrasProfs.length && !otrasProfs[0].on) ? `<section class="lst__more"><h2 class="lst__h2">Otras profesiones ${zona ? (zona.slug === ONLINE.slug ? "online" : "en " + esc(zona.nombre)) : "en el valle"}</h2>${chips(otrasProfs)}</section>` : ""}
    ${otrasZonas.length ? `<section class="lst__more"><h2 class="lst__h2">${esc(prof.plural)} por zona</h2>${chips(otrasZonas)}</section>` : ""}

    <aside class="perfil__help lst__join">
      <p><strong>¿Sos ${esc(prof.singular)}${zona && zona.slug !== ONLINE.slug ? ` y atendés en ${esc(zona.nombre)}` : ""}?</strong> Sumate gratis a la red y aparecé en esta página. <a href="/sumate">Cómo sumarte</a></p>
    </aside>
    <aside class="perfil__help">
      <p><strong>¿Es una urgencia?</strong> Llamá gratis al <a href="tel:08009990091">0800 999 0091</a> (24 h), al <a href="tel:107">107</a> o al <a href="tel:911">911</a>.</p>
    </aside>
  </main>
  ${footer()}
</body>
</html>`;
}

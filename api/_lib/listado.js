// Páginas por profesión y zona: /psicologos, /psicologos/alta-gracia, /salud-mental/online…
import {
  esc, whatsappLink, modalidadLabel, edadesLabel, profilePath, avatarHTML
} from "../../js/utils.js";
import {
  ONLINE, matchListado, listadoPath, listadoTitulo, combinaciones,
  TEMAS, matchTema, temaPath, REINTEGRO, coberturas, matchCobertura, coberturaPath, enZona, colecciones,
  matchAcceso, accesoPath
} from "../../js/seo.js";
import { head, header, footer, sprite } from "./render.js";
import { DESTACADOS } from "../../js/config.js";
import { SITE } from "./firestore.js";

const ordenar = (lista) => lista.sort((a, b) => (DESTACADOS.includes(b.id) - DESTACADOS.includes(a.id)) || (b.aceptaNuevos - a.aceptaNuevos) || (b.verificado - a.verificado) || (!!b.foto - !!a.foto) || a.nombre.localeCompare(b.nombre, "es"));
const crumbsHTML = (crumbs) => `<nav class="perfil__crumbs" aria-label="Ruta">${crumbs.map(([name, href], i) => i === crumbs.length - 1 ? `<span aria-current="page">${esc(name)}</span>` : `<a href="${esc(href)}">${esc(name)}</a>`).join(" › ")}</nav>`;
const urgencia = `<aside class="perfil__help">
      <p><strong>¿Es una urgencia?</strong> Llamá gratis al <a href="tel:08009990091">0800 999 0091</a> (24 h), al <a href="tel:107">107</a> o al <a href="tel:911">911</a>.</p>
    </aside>`;
const ld = (crumbs, titulo, lista) => [
  { "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: crumbs.map(([name, href], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE + href })) },
  lista.length ? { "@context": "https://schema.org", "@type": "ItemList", name: titulo, numberOfItems: lista.length,
    itemListElement: lista.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: SITE + profilePath(p), name: p.nombre })) } : null
].filter(Boolean);
const ldScript = (data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;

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

/**
 * Páginas por temática (/tema/duelo, /tema/duelo/alta-gracia) y por cobertura
 * (/obra-social/apross, /obra-social/reintegro/online).
 * @param {"tema"|"obra"} tipo
 */
export function renderColeccion(profs, tipo, item, zona, markSymbol) {
  if (tipo === "acceso") return renderAcceso(profs, item, zona, markSymbol);
  const esTema = tipo === "tema";
  const pathOf = esTema ? temaPath : coberturaPath;
  const base = esTema ? matchTema(profs, item) : matchCobertura(profs, item);
  const lista = ordenar(enZona(base, zona));
  const n = lista.length;
  const donde = !zona ? "en el Valle de Paravachasca" : zona.slug === ONLINE.slug ? "con atención online" : `en ${zona.nombre}`;
  const titulo = esTema
    ? `${item.nombre}: profesionales ${donde}`
    : item.reintegro ? `Profesionales que emiten factura para reintegro ${donde}` : `Profesionales que atienden por ${item.nombre} ${donde}`;
  const path = pathOf(item.slug, zona?.slug);
  const desc = n
    ? (esTema ? `${n} ${n === 1 ? "profesional trabaja" : "profesionales trabajan"} ${item.nombre.toLowerCase()} ${donde}. Mirá enfoques, obras sociales y valores, y escribiles directo por WhatsApp.`
              : `${n} ${n === 1 ? "profesional" : "profesionales"} de salud mental ${item.reintegro ? "con factura para reintegro" : "que atienden por " + item.nombre} ${donde}. Contacto directo por WhatsApp, sin intermediarios.`)
    : `Buscá profesionales ${donde} en Ariadna, la red de salud mental del Valle de Paravachasca.`;
  const lead = n
    ? `<strong>${n} ${n === 1 ? "profesional" : "profesionales"}</strong> ${donde}${esTema ? `, según las temáticas que cada uno cargó en su ficha` : ""}. Escribiles directo por WhatsApp: sin intermediarios, sin registro y sin costo.`
    : `Todavía no hay profesionales ${donde} en esta página. Probá con todo el valle o con atención online.`;
  const intro = esTema ? item.intro : item.reintegro
    ? "Si tu obra social o prepaga reconoce reintegros, estos profesionales te dan la factura para presentarla. Consultá antes con tu cobertura cuánto reintegra y qué requisitos pide."
    : `La cobertura puede cambiar según el plan y el tipo de prestación. Antes del primer turno, confirmá con cada profesional si atiende por ${item.nombre} y si hay coseguro.`;

  // Links: otras zonas de esta página y otras temáticas o coberturas.
  const todas = colecciones(profs);
  const otrasZonas = todas.filter((c) => c.tipo === tipo && c.item.slug === item.slug && c.zona)
    .map((c) => ({ href: c.path, label: c.zona.nombre, n: c.n, on: c.zona.slug === zona?.slug }));
  const hermanas = todas.filter((c) => c.tipo === tipo && !c.zona && c.item.slug !== item.slug)
    .sort((a, b) => b.n - a.n).slice(0, esTema ? 20 : 16)
    .map((c) => ({ href: c.path, label: c.item.nombre, n: c.n }));

  const filtros = new URLSearchParams();
  if (!esTema) { if (item.reintegro) filtros.set("extra", "factura"); else filtros.set("obra", item.nombre); }
  else filtros.set("q", item.slug.replace(/-/g, " ").replace("y crianza", "").trim());
  if (zona && zona.slug !== ONLINE.slug) filtros.set("localidad", zona.nombre);
  if (zona?.slug === ONLINE.slug) filtros.set("modalidad", "online");

  const hub = esTema ? ["Temáticas", "/temas"] : ["Obras sociales", "/obra-social"];
  const crumbs = [["Inicio", "/"], hub, [item.nombre, pathOf(item.slug)]];
  if (zona) crumbs.push([zona.nombre, path]);

  return head({
    title: `${titulo} | Red Ariadna`, desc, url: SITE + path, image: `${SITE}/icons/og-image.png`, noindex: !n, type: "website",
    extra: ldScript(ld(crumbs, titulo, lista))
  }) + `
<body class="perfil-page">
  ${sprite(markSymbol)}
  ${header()}
  <main class="perfil lst" id="contenido">
    ${crumbsHTML(crumbs)}
    <header class="lst__head">
      <h1 class="perfil__name">${esc(titulo)}</h1>
      <p class="lst__lead">${lead}</p>
      <p class="lst__intro">${esc(intro)}</p>
      <p><a class="btn btn-primary" href="/?${esc(filtros.toString())}">Buscar con más filtros</a></p>
    </header>
    ${n ? `<h2 class="sr-only">Profesionales</h2><ul class="lst__list">${lista.map(cardHTML).join("")}</ul>` : ""}
    ${otrasZonas.length > 1 || (otrasZonas.length && !otrasZonas[0].on) ? `<section class="lst__more"><h2 class="lst__h2">${esc(item.nombre)} por zona</h2>${chips(otrasZonas)}</section>` : ""}
    ${hermanas.length ? `<section class="lst__more"><h2 class="lst__h2">${esTema ? "Otras temáticas" : "Otras obras sociales"}</h2>${chips(hermanas)}</section>` : ""}
    <aside class="perfil__help lst__join">
      <p><strong>¿Sos profesional${esTema ? ` y trabajás ${esc(item.nombre.toLowerCase())}` : item.reintegro ? "" : ` y atendés por ${esc(item.nombre)}`}?</strong> Sumate gratis a la red${esTema ? " y cargá tus temáticas en la ficha" : ""}. <a href="/sumate">Cómo sumarte</a></p>
    </aside>
    ${urgencia}
  </main>
  ${footer()}
</body>
</html>`;
}

/** Páginas por condición de acceso: /valor-social, /consultorio-accesible/alta-gracia… */
function renderAcceso(profs, item, zona, markSymbol) {
  const lista = ordenar(enZona(matchAcceso(profs, item), zona));
  const n = lista.length;
  const donde = !zona ? "en el Valle de Paravachasca" : zona.slug === ONLINE.slug ? "con atención online" : `en ${zona.nombre}`;
  const titulo = `${item.titulo} ${donde}`;
  const path = accesoPath(item.slug, zona?.slug);
  const desc = n
    ? `${n} ${n === 1 ? "profesional" : "profesionales"} de salud mental ${item.frase} ${donde}. Contacto directo por WhatsApp, sin intermediarios.`
    : `Buscá profesionales ${donde} en Ariadna, la red de salud mental del Valle de Paravachasca.`;
  const lead = n
    ? `<strong>${n} ${n === 1 ? "profesional" : "profesionales"}</strong> ${item.frase} ${donde}, según lo que cada uno marcó en su ficha. Escribiles directo por WhatsApp.`
    : `Todavía no hay profesionales ${item.frase} ${donde}. Probá con todo el valle o con atención online.`;
  const todas = colecciones(profs);
  const otrasZonas = todas.filter((c) => c.tipo === "acceso" && c.item.slug === item.slug && c.zona)
    .map((c) => ({ href: c.path, label: c.zona.nombre, n: c.n, on: c.zona.slug === zona?.slug }));
  const hermanas = todas.filter((c) => c.tipo === "acceso" && !c.zona && c.item.slug !== item.slug)
    .map((c) => ({ href: c.path, label: c.item.nombre, n: c.n }));
  const filtros = new URLSearchParams({ extra: item.extra });
  if (zona && zona.slug !== ONLINE.slug) filtros.set("localidad", zona.nombre);
  if (zona?.slug === ONLINE.slug) filtros.set("modalidad", "online");
  const crumbs = [["Inicio", "/"], [item.nombre, accesoPath(item.slug)]];
  if (zona) crumbs.push([zona.nombre, path]);
  const gratis = item.extra === "valorSocial" || item.extra === "primeraSinCargo";
  return head({
    title: `${titulo} | Red Ariadna`, desc, url: SITE + path, image: `${SITE}/icons/og-image.png`, noindex: !n, type: "website",
    extra: ldScript(ld(crumbs, titulo, lista))
  }) + `
<body class="perfil-page">
  ${sprite(markSymbol)}
  ${header()}
  <main class="perfil lst" id="contenido">
    ${crumbsHTML(crumbs)}
    <header class="lst__head">
      <h1 class="perfil__name">${esc(titulo)}</h1>
      <p class="lst__lead">${lead}</p>
      <p class="lst__intro">${esc(item.intro)}</p>
      <p><a class="btn btn-primary" href="/?${esc(filtros.toString())}">Buscar con más filtros</a>${gratis ? ` <a class="btn btn-outline" href="/recursos">Ayuda gratuita</a>` : ""}</p>
    </header>
    ${n ? `<h2 class="sr-only">Profesionales</h2><ul class="lst__list">${lista.map(cardHTML).join("")}</ul>` : ""}
    ${otrasZonas.length > 1 || (otrasZonas.length && !otrasZonas[0].on) ? `<section class="lst__more"><h2 class="lst__h2">${esc(item.nombre)} por zona</h2>${chips(otrasZonas)}</section>` : ""}
    ${hermanas.length ? `<section class="lst__more"><h2 class="lst__h2">Otras formas de acceso</h2>${chips(hermanas)}</section>` : ""}
    <aside class="perfil__help lst__join">
      <p><strong>¿Sos profesional y ofrecés ${esc(item.nombre.toLowerCase())}?</strong> Marcalo en tu ficha para aparecer acá. <a href="/sumate">Cómo sumarte</a></p>
    </aside>
    ${urgencia}
  </main>
  ${footer()}
</body>
</html>`;
}

/** Índices /temas y /obra-social: todas las páginas con al menos una persona. */
export function renderIndice(profs, tipo, markSymbol) {
  const esTema = tipo === "tema";
  const items = colecciones(profs).filter((c) => c.tipo === tipo && !c.zona);
  if (!esTema) items.sort((a, b) => (b.item.reintegro - a.item.reintegro) || b.n - a.n || a.item.nombre.localeCompare(b.item.nombre, "es"));
  const titulo = esTema ? "Profesionales de salud mental por temática" : "Profesionales de salud mental por obra social";
  const path = esTema ? "/temas" : "/obra-social";
  const intro = esTema
    ? "Elegí una temática para ver qué profesionales del Valle de Paravachasca la trabajan, según lo que cargó cada uno en su ficha."
    : "Elegí tu obra social o prepaga para ver qué profesionales del Valle de Paravachasca atienden por ella. La cobertura puede variar según el plan: confirmala antes del primer turno.";
  const crumbs = [["Inicio", "/"], [esTema ? "Temáticas" : "Obras sociales", path]];
  return head({
    title: `${titulo} | Red Ariadna`, desc: intro, url: SITE + path, image: `${SITE}/icons/og-image.png`, type: "website",
    extra: ldScript(ld(crumbs, titulo, []))
  }) + `
<body class="perfil-page">
  ${sprite(markSymbol)}
  ${header()}
  <main class="perfil lst" id="contenido">
    ${crumbsHTML(crumbs)}
    <header class="lst__head">
      <h1 class="perfil__name">${esc(titulo)}</h1>
      <p class="lst__intro">${esc(intro)}</p>
    </header>
    <section class="lst__more"><h2 class="sr-only">${esTema ? "Temáticas" : "Obras sociales"}</h2>${chips(items.map((c) => ({ href: c.path, label: c.item.nombre, n: c.n })))}</section>
    <section class="lst__more"><h2 class="lst__h2">${esTema ? "También podés buscar por obra social" : "También podés buscar por temática"}</h2>
      <p><a class="btn btn-outline" href="${esTema ? "/obra-social" : "/temas"}">${esTema ? "Ver obras sociales" : "Ver temáticas"}</a></p></section>
    ${urgencia}
  </main>
  ${footer()}
</body>
</html>`;
}

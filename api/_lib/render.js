// Página pública de cada profesional (HTML del servidor: la ve Google y la vista previa de WhatsApp/redes).
import {
  esc, whatsappLink, formatWhatsApp, modalidadLabel, edadesLabel, formatosLabel, splitList,
  initials, avatarColor, EXTRAS, profilePath, avatarHTML, fotoUrl, richText, plainText, confirmadoTexto
} from "../../js/utils.js";
import { firebaseConfig } from "../../js/config.js";
import { SITE } from "./firestore.js";
import { PROFESIONES, ZONAS, listadoPath } from "../../js/seo.js";

const MARK = '<svg class="brand__mark" viewBox="0 0 160 92" aria-hidden="true"><use href="#ariadna-mark"/></svg>';

export function sprite(markSymbol) {
  // Íconos mínimos que usa la página (mismo trazo que el sitio)
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${markSymbol}
  <symbol id="i-whatsapp" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.4.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></symbol>
  <symbol id="i-phone" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z"/></symbol>
  <symbol id="i-share" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></g></symbol>
  <symbol id="i-pin" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12Z"/><circle cx="12" cy="10" r="2.5"/></g></symbol>
  <symbol id="i-check" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="m5 12.5 4.5 4.5L19 7.5"/></symbol>
  <symbol id="i-google" viewBox="0 0 24 24"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3Z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22Z"/><path fill="#FBBC05" d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2L6.4 14Z"/><path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10C7.2 7.7 9.4 6 12 6Z"/></symbol>
  </defs></svg>`;
}

export function profileTitle(p) {
  const donde = p.localidades.length ? ` en ${p.localidades.slice(0, 2).join(" y ")}` : "";
  return `${p.nombre} · ${p.categoriaLabel}${donde}`;
}

export function profileDescription(p) {
  const parts = [];
  if (p.terapia) parts.push(`Enfoque: ${p.terapia}.`);
  const ed = edadesLabel(p.atencion); if (ed.length) parts.push(`Atiende ${ed.join(", ").toLowerCase()}.`);
  const mods = modalidadLabel(p.modalidades); if (mods.length) parts.push(mods.join(" y ") + ".");
  if (p.obras.length) parts.push(`Obras sociales: ${p.obras.slice(0, 4).join(", ")}.`);
  const base = p.sobreMi ? plainText(p.sobreMi).replace(/\s+/g, " ").slice(0, 150) + (p.sobreMi.length > 150 ? "…" : "") + " " : "";
  return (base + parts.join(" ") + " Contacto directo por WhatsApp en Red Ariadna, Salud Mental Paravachasca.").slice(0, 300);
}

function jsonLd(p, url) {
  const places = p.lugares.map((l) => ({
    "@type": "Place",
    name: l.nombre || undefined,
    address: { "@type": "PostalAddress", streetAddress: l.direccion || undefined, addressLocality: l.localidad || undefined, addressRegion: "Córdoba", addressCountry: "AR" },
    geo: l.coords ? { "@type": "GeoCoordinates", latitude: l.coords.lat, longitude: l.coords.lng } : undefined
  }));
  const sameAs = [p.instagram, p.facebook, p.linkedin, p.web, p.googleMaps].filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url,
    dateModified: p.updatedAt ? new Date(p.updatedAt).toISOString() : undefined,
    mainEntity: {
      "@type": "Person",
      name: p.nombre,
      jobTitle: p.categoriaLabel,
      image: p.foto ? SITE + fotoUrl(p) : undefined,
      description: p.sobreMi ? plainText(p.sobreMi).slice(0, 500) : undefined,
      knowsAbout: splitList(p.sintomas).slice(0, 15),
      telephone: p.whatsapp ? "+" + p.whatsapp : undefined,
      email: p.email || undefined,
      workLocation: places.length ? places : undefined,
      areaServed: p.localidades.length ? p.localidades.map((l) => ({ "@type": "City", name: l })) : { "@type": "Place", name: "Valle de Paravachasca, Córdoba" },
      sameAs: sameAs.length ? sameAs : undefined,
      memberOf: { "@type": "Organization", name: "Red Ariadna · Salud Mental Paravachasca", url: SITE }
    }
  };
}

function lugarHTML(l, i, total) {
  const q = l.coords ? `${l.coords.lat},${l.coords.lng}` : encodeURIComponent([l.nombre, l.direccion, l.localidad, "Córdoba, Argentina"].filter(Boolean).join(", "));
  return `<div class="lugar-ficha">
    <div class="lugar-ficha__txt">
      ${total > 1 ? `<span class="lugar__num" aria-hidden="true">${i + 1}</span>` : `<svg class="i" aria-hidden="true"><use href="#i-pin"/></svg>`}
      <div>${l.nombre ? `<strong>${esc(l.nombre)}</strong>` : ""}${l.direccion ? `<span>${esc(l.direccion)}</span>` : ""}${l.localidad ? `<small>${esc(l.localidad)}</small>` : ""}</div>
    </div>
    ${l.coords || l.direccion ? `<div class="lugar-ficha__nav">
      <a class="btn btn-outline btn-sm" href="https://www.google.com/maps/dir/?api=1&destination=${q}" target="_blank" rel="noopener">Cómo llegar</a>
      ${l.coords ? `<a class="btn btn-ghost btn-sm" href="https://waze.com/ul?ll=${l.coords.lat},${l.coords.lng}&navigate=yes" target="_blank" rel="noopener">Waze</a>` : ""}
    </div>` : ""}
  </div>`;
}

function osmEmbed(c) {
  const d = 0.006;
  const bbox = [c.lng - d, c.lat - d * 0.6, c.lng + d, c.lat + d * 0.6].map((n) => n.toFixed(5)).join(",");
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${c.lat.toFixed(6)},${c.lng.toFixed(6)}`;
}

export const head = ({ title, desc, url, image, noindex, extra = "", type = "profile" }) => `<!DOCTYPE html>
<html lang="es-AR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  ${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${esc(url)}">`}
  <meta name="theme-color" content="#f5f3ee" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#14211f" media="(prefers-color-scheme: dark)">
  <meta property="og:type" content="${type}">
  <meta property="og:site_name" content="Red Ariadna · Salud Mental Paravachasca">
  <meta property="og:locale" content="es_AR">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${esc(url)}">
  <meta property="og:image" content="${esc(image)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${esc(title)}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="/icons/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
  <link rel="manifest" href="/manifest.webmanifest">
  <link rel="preload" href="/fonts/dm-sans-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/fonts/dm-serif-display-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/css/styles.css">
  <link rel="stylesheet" href="/css/perfil.css">
  ${extra}
</head>`;

export const header = () => `
  <div class="crisis-bar" role="note">
    <a href="/#ayuda-urgente" class="crisis-bar__link"><span class="crisis-bar__long">¿Estás en crisis o pensando en hacerte daño?</span><span class="crisis-bar__short">¿En crisis o pensando en hacerte daño?</span> <strong>Ayuda urgente<span class="crisis-bar__long">, gratis y 24 h</span></strong> <span aria-hidden="true">→</span></a>
  </div>
  <header class="site-header">
    <div class="site-header__inner">
      <a href="/" class="brand" aria-label="Red Ariadna, ir al buscador">${MARK}
        <span class="brand__text"><span class="brand__name"><span class="brand__red">Red</span> Ariadna</span><span class="brand__tag">Salud mental · Valle de Paravachasca</span></span>
      </a>
      <a href="/" class="btn btn-outline perfil__back">Ver más profesionales</a>
    </div>
  </header>`;

export const footer = () => `
  <footer class="site-footer">
    <div class="site-footer__inner">
      <div class="site-footer__brand">${MARK}<p><strong>Red Ariadna</strong> · Salud mental · Valle de Paravachasca</p></div>
      <p class="site-footer__legal">Ariadna es un directorio comunitario y gratuito: no brinda atención, no intermedia turnos ni cobra comisiones. Cada profesional es responsable de la información que publica.</p>
      <nav class="site-footer__links" aria-label="Información">
        <a href="/">Buscar profesionales</a>
        <a href="/salud-mental">Explorar por zona</a>
        <a href="/aprender">Aprender</a>
        <a href="/recursos">Ayuda gratuita</a>
        <a href="/#preguntas-frecuentes">Preguntas frecuentes</a>
        <a href="/#ayuda-urgente">Ayuda urgente</a>
        <a href="/sumate">¿Sos profesional? Sumate</a>
        <a href="/sobre">Sobre Ariadna</a>
        <a href="/privacidad.html">Privacidad y términos</a>
      </nav>
      <nav class="site-footer__social" aria-label="Redes sociales de Red Ariadna">
        <a href="https://www.instagram.com/red.ariadna/" target="_blank" rel="noopener me"><svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></g></svg><span>Instagram</span></a>
        <a href="https://www.facebook.com/Red.Ariadna/" target="_blank" rel="noopener me"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8Z"/></svg><span>Facebook</span></a>
        <a href="https://www.threads.com/@red.ariadna" target="_blank" rel="noopener me"><svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.5"/><path d="M15.5 8.5v5a2.5 2.5 0 0 0 5 0V12a8.5 8.5 0 1 0-3.4 6.8"/></g></svg><span>Threads</span></a>
        <a href="https://www.linkedin.com/company/red-ariadna/" target="_blank" rel="noopener me"><svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"/></g></svg><span>LinkedIn</span></a>
      </nav>
    </div>
  </footer>`;

function crumbs(p) {
  const prof = PROFESIONES.find((x) => x.value === p.categoria) || PROFESIONES.at(-1);
  const loc = p.localidades[0];
  const zona = loc && ZONAS.find((z) => z.nombre === loc);
  return `<nav class="perfil__crumbs" aria-label="Ruta"><a href="/">Inicio</a> › <a href="${listadoPath(prof.slug)}">${esc(prof.plural)}</a>${zona ? ` › <a href="${listadoPath(prof.slug, zona.slug)}">${esc(zona.nombre)}</a>` : ""}</nav>`;
}

export function renderProfile(p, markSymbol) {
  const url = SITE + profilePath(p);
  const title = profileTitle(p);
  const desc = profileDescription(p);
  const wa = whatsappLink(p.whatsapp, { nombreProf: p.nombre, mensaje: "Te escribo desde tu perfil en Red Ariadna (Salud Mental Paravachasca). Quería consultar por un turno." });
  const mods = modalidadLabel(p.modalidades), edades = edadesLabel(p.atencion), formatos = formatosLabel(p.terapias);
  const links = [
    p.instagram && ["Instagram", p.instagram], p.web && ["Sitio web", p.web], p.linkedin && ["LinkedIn", p.linkedin],
    p.facebook && ["Facebook", p.facebook], p.email && ["Email", `mailto:${p.email}`]
  ].filter(Boolean);
  const firstCoords = p.lugares.find((l) => l.coords)?.coords;
  const upd = p.updatedAt ? new Date(p.updatedAt).toLocaleDateString("es-AR", { month: "long", year: "numeric", timeZone: "America/Argentina/Cordoba" }) : "";
  const cfg = { k: firebaseConfig.apiKey, p: firebaseConfig.projectId, id: p.id };

  return head({ title: `${title} | Red Ariadna`, desc, url, image: `${SITE}/og/${p.id}.png?v=${p.updatedAt || 0}`,
    extra: `<script type="application/ld+json">${JSON.stringify(jsonLd(p, url)).replace(/</g, "\\u003c")}</script>` }) + `
<body class="perfil-page">
  ${sprite(markSymbol)}
  ${header()}
  <main class="perfil" id="contenido">
    ${crumbs(p)}
    <article class="ficha perfil__card">
      <div class="ficha__top">
        ${avatarHTML(p, "avatar--lg")}
        <div>
          <span class="card__cat">${esc(p.categoriaLabel)}</span>
          <h1 class="perfil__name">${esc(p.nombre)}</h1>
          <p class="ficha__mat">${p.matricula ? `Matrícula ${esc(p.matricula)}` : "Matrícula no informada"}
            ${p.verificado ? ` · <span class="badge badge--ok"><svg class="i"><use href="#i-check"/></svg>Verificada</span>` : ""}</p>
          ${p.aceptaNuevos ? `<p class="ficha__avail is-ok"><span aria-hidden="true">●</span> Tomando pacientes nuevos</p>` : `<p class="ficha__avail"><span aria-hidden="true">●</span> Sin turnos por ahora</p>`}
          ${confirmadoTexto(p) ? `<p class="ficha__confirm">${esc(confirmadoTexto(p))}</p>` : ""}
          ${p.localidades.length ? `<p class="perfil__where"><svg class="i" aria-hidden="true"><use href="#i-pin"/></svg>${esc(p.localidades.join(" · "))}${p.modalidades.online ? " · También online" : ""}</p>` : (p.modalidades.online ? `<p class="perfil__where">Atención online</p>` : "")}
        </div>
      </div>

      <div class="ficha__cta perfil__cta">
        ${wa ? `<a class="btn btn-wa btn-lg" href="${esc(wa)}" target="_blank" rel="noopener" data-contact><svg class="i" aria-hidden="true"><use href="#i-whatsapp"/></svg>Escribir por WhatsApp</a>` : ""}
        ${p.whatsapp ? `<a class="btn btn-icon" href="tel:+${esc(p.whatsapp)}" data-contact aria-label="Llamar al ${esc(formatWhatsApp(p.whatsapp))}" title="Llamar"><svg class="i"><use href="#i-phone"/></svg></a>` : ""}
        <button type="button" class="btn btn-icon" id="perfil-share" aria-label="Compartir este perfil" title="Compartir"><svg class="i"><use href="#i-share"/></svg></button>
      </div>

      ${p.sobreMi ? `<section><h2>Sobre mí</h2><div class="ficha__about">${richText(p.sobreMi)}</div></section>` : ""}

      <div class="ficha__grid">
        ${p.terapia ? `<div class="ficha__box"><h3>Enfoque</h3><p>${esc(p.terapia)}</p></div>` : ""}
        ${mods.length ? `<div class="ficha__box"><h3>Modalidad</h3><p>${mods.join(" · ")}</p></div>` : ""}
        ${edades.length ? `<div class="ficha__box"><h3>Edades</h3><p>${esc(edades.join(", "))}</p></div>` : ""}
        ${formatos.length ? `<div class="ficha__box"><h3>Formato</h3><p>${esc(formatos.join(", "))}</p></div>` : ""}
        ${p.precio ? `<div class="ficha__box"><h3>Valor de la sesión</h3><p class="ficha__price">${esc(p.precio)}</p></div>` : ""}
        ${p.horarios ? `<div class="ficha__box"><h3>Días y horarios</h3><p>${esc(p.horarios)}</p></div>` : ""}
      </div>

      ${EXTRAS.some(([k]) => p.extras[k]) ? `<ul class="ficha__extras">${EXTRAS.filter(([k]) => p.extras[k]).map(([, label]) => `<li><svg class="i" aria-hidden="true"><use href="#i-check"/></svg>${esc(label)}</li>`).join("")}</ul>` : ""}
      ${p.sintomas ? `<section><h2>Temáticas</h2><div class="tags">${splitList(p.sintomas).map((s) => `<span class="tag">${esc(s)}</span>`).join("")}</div></section>` : ""}
      ${p.obras.length ? `<section><h2>Obras sociales / prepagas</h2><div class="tags">${p.obras.map((o) => `<span class="tag">${esc(o)}</span>`).join("")}</div></section>` : ""}

      ${p.lugares.length || p.googleMaps ? `<section><h2>Dónde atiende</h2>
        <div class="lugares-ficha">${p.lugares.map((l, i) => lugarHTML(l, i, p.lugares.length)).join("")}</div>
        ${firstCoords ? `<iframe class="perfil__map" title="Mapa del lugar de atención" loading="lazy" src="${esc(osmEmbed(firstCoords))}"></iframe>` : ""}
        ${p.googleMaps ? `<p class="ficha__google"><a class="btn btn-outline btn-sm" href="${esc(p.googleMaps)}" target="_blank" rel="noopener nofollow"><svg class="i" aria-hidden="true"><use href="#i-google"/></svg>Ver ficha y reseñas en Google</a></p>` : ""}
      </section>` : ""}

      ${links.length ? `<section><h2>Más información</h2><div class="ficha__links">${links.map(([label, href]) => `<a href="${esc(href)}" target="_blank" rel="noopener nofollow">${label}</a>`).join("")}</div></section>` : ""}

      <p class="perfil__foot">${upd ? `Actualizado en ${esc(upd)} · ` : ""}<a href="/?id=${encodeURIComponent(p.id)}">Ver en el directorio</a> · <a href="/?id=${encodeURIComponent(p.id)}&reportar=1">Reportar un error</a></p>
    </article>

    <aside class="perfil__help">
      <p><strong>¿Es una urgencia?</strong> Llamá gratis al <a href="tel:08009990091">0800 999 0091</a> (24 h), al <a href="tel:107">107</a> o al <a href="tel:911">911</a>.</p>
    </aside>
  </main>
  ${footer()}
  <script>
  (function(){
    var url=${JSON.stringify(url)}, title=${JSON.stringify(title)};
    var b=document.getElementById("perfil-share");
    b&&b.addEventListener("click",function(){
      if(navigator.share){navigator.share({title:title,text:title+" · Red Ariadna",url:url}).catch(function(){});}
      else if(navigator.clipboard){navigator.clipboard.writeText(url).then(function(){b.classList.add("is-on");b.title="¡Link copiado!";});}
      else{prompt("Copiá el link:",url);}
    });
    // Estadísticas anónimas (visitas y contactos), igual que en el directorio
    var c=${JSON.stringify(cfg)};
    function bump(f){try{var k="ariadna:stat:"+c.id+":"+f;if(sessionStorage.getItem(k))return;sessionStorage.setItem(k,"1");
      fetch("https://firestore.googleapis.com/v1/projects/"+c.p+"/databases/(default)/documents:commit?key="+c.k,{method:"POST",keepalive:true,headers:{"Content-Type":"application/json"},
      body:JSON.stringify({writes:[{transform:{document:"projects/"+c.p+"/databases/(default)/documents/stats/"+c.id,fieldTransforms:[{fieldPath:f,increment:{integerValue:"1"}}]}}]})}).catch(function(){});}catch(e){}}
    if(!/bot|crawl|spider|preview|facebookexternalhit|whatsapp/i.test(navigator.userAgent))bump("vistas");
    document.querySelectorAll("[data-contact]").forEach(function(a){a.addEventListener("click",function(){bump("contactos")})});
  })();
  </script>
</body>
</html>`;
}

export function renderNotFound(markSymbol, { paused = false, page = false } = {}) {
  if (page) return head({ title: "Página no encontrada · Red Ariadna", desc: "Esta página no existe.", url: SITE, image: `${SITE}/icons/og-image.png`, noindex: true }) + `
<body class="perfil-page">
  ${sprite(markSymbol)}
  ${header()}
  <main class="perfil perfil--empty">
    <h1>No encontramos esta página</h1>
    <p>Puede que el link esté incompleto. Podés buscar profesionales de salud mental del valle por nombre, zona o temática.</p>
    <p><a class="btn btn-primary btn-lg" href="/">Buscar profesionales</a> <a class="btn btn-outline btn-lg" href="/salud-mental">Explorar por zona</a></p>
  </main>
  ${footer()}
</body>
</html>`;
  return head({ title: "Perfil no disponible · Red Ariadna", desc: "Este perfil no está disponible.", url: SITE, image: `${SITE}/icons/og-image.png`, noindex: true }) + `
<body class="perfil-page">
  ${sprite(markSymbol)}
  ${header()}
  <main class="perfil perfil--empty">
    <h1>${paused ? "Este perfil está pausado" : "No encontramos este perfil"}</h1>
    <p>${paused ? "La persona pausó su ficha por un tiempo." : "Puede que se haya dado de baja o que el link esté incompleto."} En Ariadna hay más profesionales de salud mental del valle.</p>
    <p><a class="btn btn-primary btn-lg" href="/">Buscar profesionales</a></p>
  </main>
  ${footer()}
</body>
</html>`;
}

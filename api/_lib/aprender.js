// Páginas de "Aprender": /aprender y /aprender/<tema> (HTML del servidor, indexable por Google)
import { esc } from "../../js/utils.js";
import { ARTICULOS, FILOSOFOS, filosofoDe } from "../../js/aprender.js";
import { SITE } from "./firestore.js";
import { head, header, footer, sprite } from "./render.js";

const VEREDICTO = { mito: "Mito", evidencia: "Lo dice la evidencia", depende: "Depende" };
const ld = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`;
const crumbs = (items) => `<nav class="perfil__crumbs" aria-label="Ruta">${items.map(([n, h], i) => i === items.length - 1 ? `<span aria-current="page">${esc(n)}</span>` : `<a href="${esc(h)}">${esc(n)}</a>`).join(" › ")}</nav>`;

const urgencia = `<aside class="perfil__help"><p><strong>¿Es una urgencia?</strong> Si vos o alguien cercano piensa en hacerse daño, llamá gratis al <a href="tel:08009990091">0800 999 0091</a> (salud mental, 24 h), al <a href="tel:08003451435">0800 345 1435</a> (asistencia al suicida), al <a href="tel:107">107</a> o al <a href="tel:911">911</a>.</p></aside>`;

function cita(f, puente) {
  return `<figure class="apr-quote">
      <blockquote>“${esc(f.cita)}”</blockquote>
      <figcaption>${esc(f.autor)} · <cite>${esc(f.fuente)}</cite></figcaption>
      ${puente ? `<p>${esc(puente)}</p>` : ""}
    </figure>`;
}

export function renderAprenderIndex(markSymbol) {
  const url = SITE + "/aprender";
  const title = "Aprender sobre salud mental · Red Ariadna";
  const desc = "Artículos breves para entender la salud mental haciéndose preguntas: ansiedad, duelo, cómo acompañar, a quién consultar y cuándo pedir ayuda.";
  return head({
    title, desc, url, image: `${SITE}/icons/og-image.png`, type: "website",
    extra: ld({ "@context": "https://schema.org", "@type": "CollectionPage", name: title, url, description: desc,
      hasPart: ARTICULOS.map((a) => ({ "@type": "Article", headline: a.titulo, url: `${SITE}/aprender/${a.slug}` })) })
  }) + `
<body class="perfil-page">
  ${sprite(markSymbol)}
  ${header()}
  <main class="perfil apr" id="contenido">
    ${crumbs([["Inicio", "/"], ["Aprender", "/aprender"]])}
    <header class="apr__head">
      <p class="apr__kicker">Aprender</p>
      <h1 class="perfil__name">Entender lo que nos pasa, haciéndonos preguntas</h1>
      <p class="lst__lead">Artículos breves para pensar la salud mental sin memorizar definiciones: cada uno empieza con una pregunta, te invita a observar, a poner a prueba ideas comunes y a investigar en tu propia vida.</p>
    </header>

    <ul class="apr-list">
      ${ARTICULOS.map((a) => `<li class="apr-card">
        <a href="/aprender/${esc(a.slug)}">
          <span class="apr-card__q">${esc(a.pregunta.split("?")[0])}?</span>
          <span class="apr-card__t">${esc(a.titulo)}</span>
          <span class="apr-card__d">${esc(a.bajada)}</span>
          <span class="apr-card__m">${a.minutos} min de lectura →</span>
        </a>
      </li>`).join("")}
    </ul>

    <section class="apr-method">
      <h2 class="lst__h2">Cómo están pensados estos artículos</h2>
      <p>Siguen el enfoque de <strong>enseñanza por indagación</strong> que propone la investigadora argentina Melina Furman: aprender no es repetir información, sino hacerse preguntas, mirar evidencias y conectar las ideas con la vida real. Por eso cada artículo tiene:</p>
      <ol class="apr-steps">
        <li><b>Una pregunta para pensar</b>, antes de cualquier explicación.</li>
        <li><b>Veo, pienso, me pregunto</b>: una escena cotidiana para observar.</li>
        <li><b>Lo esencial</b>: pocas ideas, bien entendidas (“menos es más”).</li>
        <li><b>¿Mito o evidencia?</b>: frases comunes para poner a prueba.</li>
        <li><b>Probalo</b>: una pequeña investigación sobre tu propia vida.</li>
        <li><b>Para pensar con…</b> un filósofo o pensador.</li>
        <li><b>Cierre 3-2-1</b>: lo que te llevás, lo que te preguntás y lo que vas a probar.</li>
      </ol>
    </section>

    <section>
      <h2 class="lst__h2">Pensadores que nos ayudan a pensar</h2>
      <div class="apr-quotes">${FILOSOFOS.map((f) => cita(f, f.idea)).join("")}</div>
    </section>

    <p class="apr-note">Estos contenidos son información general con fines educativos: no reemplazan una consulta con un profesional.</p>
    ${urgencia}
  </main>
  ${footer()}
</body>
</html>`;
}

export function renderArticulo(a, markSymbol) {
  const url = `${SITE}/aprender/${a.slug}`;
  const title = `${a.titulo} | Aprender · Red Ariadna`;
  const f = filosofoDe(a);
  const otros = ARTICULOS.filter((x) => x !== a).slice(0, 3);
  return head({
    title, desc: a.bajada, url, image: `${SITE}/icons/og-image.png`, type: "article",
    extra: ld([
      { "@context": "https://schema.org", "@type": "Article", headline: a.titulo, description: a.bajada, url, inLanguage: "es-AR",
        author: { "@type": "Organization", name: "Red Ariadna" }, publisher: { "@type": "Organization", name: "Red Ariadna", url: SITE } },
      { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [["Inicio", "/"], ["Aprender", "/aprender"], [a.titulo, "/aprender/" + a.slug]]
        .map(([name, href], k) => ({ "@type": "ListItem", position: k + 1, name, item: SITE + href })) }
    ])
  }) + `
<body class="perfil-page">
  ${sprite(markSymbol)}
  ${header()}
  <main class="perfil apr" id="contenido" data-slug="${esc(a.slug)}">
    ${crumbs([["Inicio", "/"], ["Aprender", "/aprender"], [a.titulo, "/aprender/" + a.slug]])}
    <header class="apr__head">
      <p class="apr__kicker">Aprender · ${a.minutos} min</p>
      <h1 class="perfil__name">${esc(a.titulo)}</h1>
      <p class="lst__lead">${esc(a.bajada)}</p>
    </header>

    <section class="apr-step apr-step--q">
      <h2><span>1</span> Una pregunta para pensar</h2>
      <p class="apr-big">${esc(a.pregunta)}</p>
      <p class="apr-hint">Antes de seguir leyendo, tomate un minuto para responderla a tu manera. ${esc(a.pista)}</p>
    </section>

    <section class="apr-step">
      <h2><span>2</span> Veo, pienso, me pregunto</h2>
      <p class="apr-scene">${esc(a.escena)}</p>
      <dl class="apr-vpm">
        <div><dt>Veo</dt><dd>${esc(a.veo[0])}</dd></div>
        <div><dt>Pienso</dt><dd>${esc(a.veo[1])}</dd></div>
        <div><dt>Me pregunto</dt><dd>${esc(a.veo[2])}</dd></div>
      </dl>
    </section>

    <section class="apr-step">
      <h2><span>3</span> Lo esencial</h2>
      <ol class="apr-ess">${a.esencial.map((e) => `<li><b>${esc(e.t)}</b><p>${esc(e.d)}</p></li>`).join("")}</ol>
    </section>

    <section class="apr-step">
      <h2><span>4</span> ¿Mito o evidencia?</h2>
      <p class="apr-hint">Leé cada frase, decidí qué pensás y después tocala para ver la respuesta.</p>
      <div class="apr-myths">${a.mitos.map((m) => `<details class="apr-myth">
        <summary>${esc(m.a)}</summary>
        <p><span class="apr-tag apr-tag--${m.v}">${VEREDICTO[m.v]}</span> ${esc(m.r)}</p>
      </details>`).join("")}</div>
    </section>

    <section class="apr-step">
      <h2><span>5</span> Probalo: ${esc(a.probalo.titulo)}</h2>
      <ol class="apr-try">${a.probalo.pasos.map((p) => `<li>${esc(p)}</li>`).join("")}</ol>
      <p class="apr-hint">${esc(a.probalo.nota)}</p>
    </section>

    <section class="apr-step">
      <h2><span>6</span> Para pensar con ${esc(f.autor)}</h2>
      ${cita(f, a.puente)}
    </section>

    <section class="apr-step">
      <h2><span>7</span> ¿Cuándo consultar?</h2>
      <ul class="apr-when">${a.cuando.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
      <p><a class="btn btn-primary" href="${esc(a.buscar.href)}">${esc(a.buscar.label)}</a></p>
    </section>

    <section class="apr-step apr-step--321">
      <h2><span>8</span> Cierre 3-2-1</h2>
      <p class="apr-hint">Escribir lo que aprendiste ayuda a que quede. Tus notas se guardan sólo en este dispositivo: nadie más las ve.</p>
      <label>3 ideas que me llevo<textarea data-note="3" rows="3"></textarea></label>
      <label>2 preguntas que me quedan<textarea data-note="2" rows="2"></textarea></label>
      <label>1 cosa que voy a probar<textarea data-note="1" rows="2"></textarea></label>
    </section>

    <nav class="apr-more" aria-label="Más artículos">
      <h2 class="lst__h2">Seguí aprendiendo</h2>
      <ul class="apr-list apr-list--sm">${otros.map((x) => `<li class="apr-card"><a href="/aprender/${esc(x.slug)}"><span class="apr-card__t">${esc(x.titulo)}</span><span class="apr-card__m">${x.minutos} min →</span></a></li>`).join("")}</ul>
      <p><a href="/aprender">Ver todos los artículos</a></p>
    </nav>

    <p class="apr-note">Información general con fines educativos, inspirada en el enfoque de enseñanza por indagación de Melina Furman. No reemplaza una consulta con un profesional.</p>
    ${urgencia}
  </main>
  ${footer()}
  <script>
  (function(){var s=document.querySelector("[data-slug]").dataset.slug;
    [].forEach.call(document.querySelectorAll("[data-note]"),function(t){var k="ariadna:nota:"+s+":"+t.dataset.note;
      try{t.value=localStorage.getItem(k)||""}catch(e){}
      t.addEventListener("input",function(){try{localStorage.setItem(k,t.value.slice(0,2000))}catch(e){}});});
  })();
  </script>
</body>
</html>`;
}

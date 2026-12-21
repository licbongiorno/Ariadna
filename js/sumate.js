// Página "Sumate a la red": invitación personalizada, mensajes listos y flyers con QR.
import { drawMark, drawQR, roundRect, wrapLines, fontsReady, download, C } from "./share.js";

const $ = (s) => document.querySelector(s);
const SITE = location.origin;
const params = new URLSearchParams(location.search);
const clean = (s) => String(s || "").replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 60);

function toast(msg) {
  const el = document.createElement("div");
  el.className = "toast"; el.setAttribute("role", "status"); el.textContent = msg;
  $("#toasts").appendChild(el); setTimeout(() => el.remove(), 3000);
}

// ---------- Invitación ----------
const invitedBy = clean(params.get("invita"));
if (invitedBy) {
  const el = $("#invite");
  el.textContent = `${invitedBy} te invita a sumarte a Red Ariadna`;
  el.hidden = false;
}
const nombreInput = $("#kit-nombre");
const saved = (() => { try { return localStorage.getItem("ariadna:kit-nombre") || ""; } catch { return ""; } })();
nombreInput.value = clean(params.get("de")) || saved;

const inviteLink = () => {
  const n = clean(nombreInput.value);
  return `${SITE}/sumate${n ? "?invita=" + encodeURIComponent(n) : ""}`;
};

function mensajes() {
  const n = clean(nombreInput.value), link = inviteLink();
  return {
    colegas:
`¡Hola! ${n ? `Soy ${n}. ` : ""}Te cuento de *Red Ariadna*, la red de salud mental del Valle de Paravachasca: un directorio gratuito donde las personas encuentran profesionales y les escriben directo por WhatsApp.

✅ Gratis y sin comisiones
✅ Tu perfil aparece en Google
✅ QR y tarjeta para compartir
✅ Estadísticas de visitas y contactos

Armás tu ficha en 5 minutos con tu cuenta de Google 👉 ${link}`,
    inst:
`Estimados/as:

${n ? `Mi nombre es ${n} y les escribo` : "Les escribimos"} para presentarles Red Ariadna – Salud Mental Paravachasca (${SITE}), un directorio comunitario y gratuito de profesionales de salud mental del Valle de Paravachasca (Alta Gracia y alrededores).

Ariadna permite que cualquier persona encuentre psicólogos/as, psiquiatras, acompañantes terapéuticos/as, psicopedagogos/as, terapistas ocupacionales, arteterapeutas, fonoaudiólogos/as, psicomotricistas, DAI y otras disciplinas afines por zona, temática, modalidad y obra social, y que les contacte directamente por WhatsApp. No cobra comisiones ni intermedia turnos.

Les agradeceríamos difundirla entre sus matriculados/as e integrantes. Para sumarse: ${link}

Muchas gracias.
Saludos cordiales.`,
    pub:
`¿Buscás psicólogo/a, psiquiatra, acompañante terapéutico/a o psicopedagogo/a en el Valle de Paravachasca? 🌿

En *Red Ariadna* encontrás profesionales de salud mental de Alta Gracia y alrededores (también online), con sus enfoques, obras sociales y valores, y les escribís directo por WhatsApp. Gratis y sin registrarte.

👉 ${SITE}

Si estás en crisis: 0800 999 0091 (gratis, 24 h).`
  };
}

function refresh() {
  const m = mensajes(), link = inviteLink();
  $("#msg-colegas").value = m.colegas; $("#msg-inst").value = m.inst; $("#msg-pub").value = m.pub;
  const a = $("#kit-link"); a.href = link; a.textContent = link.replace(/^https?:\/\//, "");
  updateLinks();
  drawPreviews();
}
function updateLinks() {
  const wa = (t) => "https://wa.me/?text=" + encodeURIComponent(t);
  $("#wa-colegas").href = wa($("#msg-colegas").value);
  $("#wa-inst").href = wa($("#msg-inst").value);
  $("#wa-pub").href = wa($("#msg-pub").value);
  $("#mail-inst").href = `mailto:?subject=${encodeURIComponent("Red Ariadna – Salud Mental Paravachasca")}&body=${encodeURIComponent($("#msg-inst").value)}`;
}
let t;
nombreInput.addEventListener("input", () => {
  clearTimeout(t);
  t = setTimeout(() => { try { localStorage.setItem("ariadna:kit-nombre", clean(nombreInput.value)); } catch { /* */ } refresh(); }, 250);
});
["#msg-colegas", "#msg-inst", "#msg-pub"].forEach((s) => $(s).addEventListener("input", updateLinks));

document.addEventListener("click", async (e) => {
  const c = e.target.closest("[data-copy]");
  if (c) {
    const txt = c.dataset.copy === "link" ? inviteLink() : $("#" + c.dataset.copy).value;
    try { await navigator.clipboard.writeText(txt); toast("¡Copiado!"); }
    catch { const ta = c.dataset.copy === "link" ? null : $("#" + c.dataset.copy); if (ta) { ta.select(); document.execCommand("copy"); toast("¡Copiado!"); } else prompt("Copiá el link:", txt); }
  }
  const f = e.target.closest("[data-flyer]");
  if (f) {
    f.disabled = true;
    try {
      const fmt = f.dataset.format;
      const cv = await flyer(f.dataset.flyer, fmt === "a4" ? 1240 : 1080, fmt === "a4" ? 1754 : 1920);
      download(cv, `ariadna-${f.dataset.flyer === "sumate" ? "sumate" : "comunidad"}-${fmt === "a4" ? "A4" : "historia"}.png`);
    } finally { f.disabled = false; }
  }
});

// ---------- Flyers (canvas) ----------
/** Dibuja el flyer en un canvas de W×H (diseño proporcional). */
async function flyer(kind, W, H, target) {
  await fontsReady();
  const cv = target || document.createElement("canvas");
  cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d");
  // Diseño en una columna de 1080×1920 escalada; en A4 queda centrada.
  const u = Math.min(W / 1080, H / 1920), ox = (W - 1080 * u) / 2;
  const font = (w, px, fam = "DM Sans") => `${w} ${Math.round(px * u)}px "${fam}", ${fam === "DM Sans" ? "system-ui, sans-serif" : "Georgia, serif"}`;

  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
  const rg = ctx.createRadialGradient(W, 0, 0, W, 0, 900 * u); rg.addColorStop(0, "#f6ece5"); rg.addColorStop(1, "rgba(246,236,229,0)");
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);

  // Marca
  drawMark(ctx, ox + 90 * u, 90 * u, 190 * u);
  ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";
  ctx.fillStyle = C.sage; ctx.font = font(400, 62, "DM Serif Display"); ctx.fillText("Red Ariadna", ox + 305 * u, 165 * u);
  ctx.fillStyle = C.muted; ctx.font = font(600, 21); ctx.fillText("SALUD MENTAL · VALLE DE PARAVACHASCA", ox + 307 * u, 203 * u);

  const isSumate = kind === "sumate";
  const left = ox + 90 * u, maxW = 900 * u;
  let y = 330 * u;
  ctx.fillStyle = C.terra; ctx.font = font(700, 30);
  ctx.fillText(isSumate ? "PARA PROFESIONALES DE SALUD MENTAL" : "SALUD MENTAL EN EL VALLE", left, y);
  y += 95 * u;
  ctx.fillStyle = C.ink; ctx.font = font(400, 86, "DM Serif Display");
  const title = isSumate ? "Sumate gratis a la red de salud mental del valle" : "¿Buscás quién te acompañe?";
  for (const l of wrapLines(ctx, title, maxW, 3)) { ctx.fillText(l, left, y); y += 96 * u; }
  y += 10 * u;
  ctx.fillStyle = C.muted; ctx.font = font(400, 36);
  const sub = isSumate
    ? "Que te encuentren quienes te necesitan, en el Valle de Paravachasca y online."
    : "Psicología, psiquiatría, acompañamiento terapéutico y más, en Alta Gracia y alrededores.";
  for (const l of wrapLines(ctx, sub, maxW, 3)) { ctx.fillText(l, left, y); y += 50 * u; }
  y += 40 * u;

  const items = isSumate
    ? ["Gratis y sin comisiones", "Tu perfil aparece en Google", "Te escriben directo por WhatsApp", "QR y tarjeta para compartir", "Estadísticas de visitas"]
    : ["Buscá por zona, temática y obra social", "Escribí directo por WhatsApp", "Gratis y sin registrarte", "También atención online"];
  ctx.font = font(500, 36);
  for (const it of items) {
    ctx.fillStyle = C.sage; ctx.beginPath(); ctx.arc(left + 20 * u, y - 12 * u, 20 * u, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 5 * u; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(left + 11 * u, y - 12 * u); ctx.lineTo(left + 18 * u, y - 4 * u); ctx.lineTo(left + 30 * u, y - 20 * u); ctx.stroke();
    ctx.fillStyle = C.ink; ctx.fillText(it, left + 62 * u, y);
    y += 62 * u;
  }

  // QR abajo, centrado
  const qs = Math.max(260 * u, Math.min(500 * u, H - y - 400 * u));
  const qx = (W - qs) / 2, qy = Math.max(y + 50 * u, H - qs - 330 * u);
  ctx.save(); ctx.shadowColor = "rgba(26,46,43,.12)"; ctx.shadowBlur = 40 * u; ctx.shadowOffsetY = 12 * u;
  ctx.fillStyle = "#fff"; roundRect(ctx, qx - 28 * u, qy - 28 * u, qs + 56 * u, qs + 56 * u, 32 * u); ctx.fill(); ctx.restore();
  const url = isSumate ? inviteLink() : SITE;
  drawQR(ctx, url, qx, qy, qs);
  ctx.textAlign = "center";
  ctx.fillStyle = C.ink; ctx.font = font(600, 34);
  ctx.fillText(isSumate ? "Escaneá y creá tu ficha en 5 minutos" : "Escaneá y encontrá profesional", W / 2, qy + qs + 95 * u);
  ctx.fillStyle = C.sage; ctx.font = font(600, 30);
  ctx.fillText(SITE.replace(/^https?:\/\//, "") + (isSumate ? "/sumate" : ""), W / 2, qy + qs + 140 * u);
  ctx.fillStyle = C.terra; ctx.font = `italic ${font(400, 30, "DM Serif Display")}`;
  ctx.fillText("No te sacamos del laberinto, te acercamos el hilo.", W / 2, H - 78 * u);
  ctx.fillStyle = C.muted; ctx.font = font(400, 22);
  ctx.fillText("El hilo es ese primer contacto con alguien que sepa acompañarte.", W / 2, H - 42 * u);
  if (!isSumate) {
    ctx.fillStyle = C.muted; ctx.font = font(500, 24);
    ctx.fillText("¿Crisis o urgencia? Llamá gratis al 0800 999 0091 (24 h) · 107 · 911", W / 2, H - 125 * u);
  }
  return cv;
}

function drawPreviews() {
  flyer("sumate", 540, 960, $("#fly-sumate"));
  flyer("publico", 540, 960, $("#fly-publico"));
}

refresh();
if (location.hash === "#kit") setTimeout(() => $("#kit").scrollIntoView(), 50);

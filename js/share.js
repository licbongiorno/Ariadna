// ============================================================
// Compartir un perfil: redes, link, código QR y tarjeta para imprimir.
// ============================================================
import qrcode from "./vendor/qrcode.mjs";
import { esc, profilePath } from "./utils.js";

// Logo de Ariadna (mismo trazo que el SVG) para dibujarlo en canvas.
const MARK = { thread: "M27.92 55.38 C27.93 55.45 27.95 55.67 27.99 55.82 C28.03 55.97 28.08 56.12 28.15 56.27 C28.22 56.42 28.3 56.57 28.4 56.71 C28.5 56.85 28.62 56.99 28.74 57.12 C28.87 57.25 29.02 57.37 29.18 57.48 C29.33 57.59 29.51 57.7 29.69 57.78 C29.87 57.87 30.07 57.95 30.28 58 C30.48 58.06 30.7 58.1 30.92 58.13 C31.14 58.15 31.38 58.16 31.61 58.14 C31.84 58.13 32.08 58.1 32.32 58.04 C32.56 57.99 32.8 57.92 33.04 57.82 C33.27 57.72 33.51 57.61 33.73 57.47 C33.96 57.33 34.18 57.17 34.39 56.99 C34.6 56.81 34.8 56.61 34.98 56.39 C35.17 56.18 35.34 55.94 35.49 55.68 C35.65 55.43 35.78 55.16 35.9 54.87 C36.01 54.59 36.11 54.28 36.18 53.98 C36.25 53.67 36.3 53.34 36.32 53.02 C36.34 52.69 36.34 52.35 36.31 52.01 C36.28 51.68 36.22 51.33 36.13 50.99 C36.05 50.66 35.93 50.32 35.79 49.99 C35.65 49.65 35.48 49.33 35.28 49.01 C35.08 48.7 34.86 48.39 34.61 48.11 C34.36 47.82 34.08 47.54 33.78 47.29 C33.48 47.04 33.15 46.81 32.8 46.6 C32.46 46.39 32.09 46.21 31.71 46.05 C31.33 45.9 30.92 45.77 30.51 45.67 C30.1 45.57 29.67 45.5 29.24 45.47 C28.8 45.44 28.36 45.44 27.91 45.47 C27.47 45.51 27.02 45.58 26.57 45.68 C26.13 45.79 25.69 45.93 25.25 46.1 C24.82 46.28 24.39 46.49 23.98 46.74 C23.58 46.98 23.18 47.26 22.8 47.58 C22.43 47.89 22.07 48.24 21.74 48.61 C21.41 48.99 21.1 49.39 20.83 49.82 C20.55 50.25 20.3 50.71 20.09 51.19 C19.89 51.66 19.71 52.16 19.57 52.68 C19.43 53.19 19.33 53.72 19.27 54.26 C19.21 54.8 19.19 55.35 19.22 55.9 C19.24 56.46 19.31 57.02 19.42 57.57 C19.53 58.12 19.69 58.68 19.88 59.22 C20.08 59.75 20.32 60.29 20.61 60.8 C20.89 61.31 21.21 61.81 21.58 62.28 C21.94 62.76 22.35 63.21 22.79 63.63 C23.22 64.05 23.7 64.44 24.21 64.79 C24.72 65.14 25.26 65.47 25.82 65.74 C26.38 66.02 26.98 66.26 27.59 66.45 C28.2 66.64 28.83 66.79 29.47 66.89 C30.12 66.98 30.78 67.04 31.44 67.04 C32.1 67.03 32.77 66.98 33.43 66.88 C34.09 66.78 34.76 66.63 35.41 66.42 C36.06 66.21 36.71 65.96 37.33 65.65 C37.95 65.35 38.56 64.99 39.14 64.58 C39.71 64.18 40.27 63.73 40.78 63.23 C41.3 62.74 41.79 62.2 42.23 61.63 C42.67 61.05 43.08 60.44 43.44 59.79 C43.79 59.15 44.11 58.47 44.36 57.77 C44.62 57.07 44.83 56.33 44.98 55.59 C45.13 54.85 45.23 54.08 45.27 53.32 C45.3 52.55 45.28 51.77 45.2 50.99 C45.12 50.22 44.98 49.44 44.78 48.67 C44.59 47.91 44.33 47.15 44.01 46.41 C43.69 45.68 43.31 44.95 42.88 44.27 C42.46 43.58 41.97 42.91 41.43 42.29 C40.89 41.67 40.3 41.07 39.67 40.53 C39.04 39.99 38.35 39.48 37.64 39.04 C36.92 38.59 36.16 38.19 35.38 37.86 C34.59 37.52 33.77 37.24 32.93 37.02 C32.09 36.8 31.23 36.64 30.36 36.55 C29.48 36.47 28.59 36.44 27.71 36.48 C26.82 36.53 25.92 36.64 25.05 36.82 C24.17 37 23.29 37.25 22.43 37.56 C21.58 37.87 20.74 38.25 19.93 38.7 C19.13 39.14 18.34 39.65 17.61 40.22 C16.87 40.79 16.16 41.42 15.51 42.1 C14.86 42.78 14.25 43.52 13.71 44.29 C13.16 45.07 12.66 45.91 12.23 46.77 C11.81 47.63 11.43 48.54 11.14 49.46 C10.84 50.39 10.61 51.35 10.46 52.33 C10.3 53.3 10.22 54.3 10.21 55.29 C10.2 56.28 10.27 57.3 10.41 58.29 C10.56 59.29 10.78 60.29 11.08 61.26 C11.37 62.23 11.75 63.2 12.19 64.12 C12.64 65.05 13.16 65.95 13.74 66.81 C14.33 67.67 14.98 68.5 15.7 69.26 C16.41 70.03 17.2 70.76 18.03 71.41 C18.86 72.07 19.75 72.68 20.68 73.21 C21.61 73.74 22.59 74.21 23.6 74.6 C24.61 74.98 25.67 75.3 26.73 75.54 C27.8 75.77 29.46 75.92 30 76 C40 76 46 76 60 74 C70 70 78 52 86 34 C90 25 94 15 99 15 C104 15 106 22 109 28 C111 24 113 21.5 116 21.5 C119 21.5 121 25 124 31 C131 46 140 75 156 76", fill: "M56 76 L60 74 C70 70 78 52 86 34 C90 25 94 15 99 15 C104 15 106 22 109 28 C111 24 113 21.5 116 21.5 C119 21.5 121 25 124 31 C131 46 140 75 156 76 Z", sun: {"cx": 136, "cy": 18, "r": 5} };
export const C = { bg: "#f5f3ee", terra: "#c07d5e", sage: "#3b7d69", ink: "#1a2e2b", muted: "#4f6762" };

export function profileUrl(p) { return location.origin + profilePath(p); }

export function drawMark(ctx, x, y, w) {
  const k = w / 160;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.fillStyle = C.sage; ctx.beginPath(); ctx.arc(MARK.sun.cx, MARK.sun.cy, MARK.sun.r, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createLinearGradient(0, 14, 0, 76);
  g.addColorStop(0, "rgba(192,125,94,.9)"); g.addColorStop(1, "rgba(192,125,94,.12)");
  ctx.fillStyle = g; ctx.fill(new Path2D(MARK.fill));
  ctx.strokeStyle = C.terra; ctx.lineWidth = 5.5; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.stroke(new Path2D(MARK.thread));
  ctx.restore();
}

/** Dibuja el QR (con esquinas redondeadas y el logo al centro). */
export function drawQR(ctx, text, x, y, size, { color = C.ink, bg = "#fff", logo = true } = {}) {
  const qr = qrcode(0, logo ? "H" : "M");
  qr.addData(text); qr.make();
  const n = qr.getModuleCount(), quiet = 2, cell = size / (n + quiet * 2);
  ctx.fillStyle = bg; roundRect(ctx, x, y, size, size, cell * 2); ctx.fill();
  ctx.fillStyle = color;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (!qr.isDark(r, c)) continue;
    ctx.fillRect(Math.round(x + (c + quiet) * cell), Math.round(y + (r + quiet) * cell), Math.ceil(cell), Math.ceil(cell));
  }
  if (logo) {
    const lw = size * 0.3, lh = lw * 0.62, lx = x + (size - lw) / 2, ly = y + (size - lh) / 2;
    ctx.fillStyle = bg; roundRect(ctx, lx - cell, ly - cell, lw + cell * 2, lh + cell * 2, cell * 1.5); ctx.fill();
    drawMark(ctx, lx, ly - lh * 0.05, lw);
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

export function wrapLines(ctx, text, maxW, maxLines) {
  const words = String(text).split(/\s+/), lines = [];
  let line = "";
  for (const w of words) {
    const t = line ? line + " " + w : w;
    if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) { lines.length = maxLines; lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, "…"); }
  return lines;
}

export async function fontsReady() {
  try { await Promise.all([document.fonts.load('400 80px "DM Serif Display"'), document.fonts.load('600 40px "DM Sans"'), document.fonts.load('400 40px "DM Sans"')]); } catch { /* usa respaldo */ }
}

/** Tarjeta para imprimir o subir a historias (1080×1620). */
export async function cardCanvas(p) {
  await fontsReady();
  const W = 1080, H = 1620, cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d");
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
  const rg = ctx.createRadialGradient(W, 0, 0, W, 0, 700); rg.addColorStop(0, "rgba(246,236,229,1)"); rg.addColorStop(1, "rgba(246,236,229,0)");
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  drawMark(ctx, 90, 90, 200);
  ctx.fillStyle = C.sage; ctx.font = '400 64px "DM Serif Display", Georgia, serif'; ctx.textBaseline = "alphabetic";
  ctx.fillText("Red Ariadna", 320, 170);
  ctx.fillStyle = C.muted; ctx.font = '600 22px "DM Sans", system-ui, sans-serif';
  ctx.fillText("SALUD MENTAL · VALLE DE PARAVACHASCA", 322, 210);

  ctx.textAlign = "center";
  ctx.fillStyle = C.terra; ctx.font = '600 34px "DM Sans", system-ui, sans-serif';
  ctx.fillText(p.categoriaLabel.toUpperCase(), W / 2, 380);
  ctx.fillStyle = C.ink; ctx.font = '400 84px "DM Serif Display", Georgia, serif';
  const nameLines = wrapLines(ctx, p.nombre, W - 160, 2);
  nameLines.forEach((l, i) => ctx.fillText(l, W / 2, 480 + i * 92));
  let y = 480 + nameLines.length * 92 + 10;
  ctx.fillStyle = C.muted; ctx.font = '400 34px "DM Sans", system-ui, sans-serif';
  const sub = [p.matricula ? `Mat. ${p.matricula}` : "", p.localidades.join(" · ")].filter(Boolean).join("  ·  ");
  if (sub) { wrapLines(ctx, sub, W - 200, 2).forEach((l) => { ctx.fillText(l, W / 2, y); y += 46; }); }

  const qs = 560, qx = (W - qs) / 2, qy = Math.max(y + 40, 760);
  ctx.save(); ctx.shadowColor = "rgba(26,46,43,.12)"; ctx.shadowBlur = 40; ctx.shadowOffsetY = 12;
  ctx.fillStyle = "#fff"; roundRect(ctx, qx - 30, qy - 30, qs + 60, qs + 60, 36); ctx.fill(); ctx.restore();
  drawQR(ctx, profileUrl(p), qx, qy, qs);

  ctx.fillStyle = C.ink; ctx.font = '600 36px "DM Sans", system-ui, sans-serif';
  ctx.fillText("Escaneá para ver mi perfil", W / 2, qy + qs + 110);
  ctx.fillStyle = C.muted; ctx.font = '400 30px "DM Sans", system-ui, sans-serif';
  ctx.fillText("y escribirme por WhatsApp", W / 2, qy + qs + 156);
  ctx.fillStyle = C.terra; ctx.font = 'italic 400 30px "DM Serif Display", Georgia, serif';
  ctx.fillText("No te sacamos del laberinto, te acercamos el hilo.", W / 2, H - 95);
  ctx.fillStyle = C.muted; ctx.font = '400 24px "DM Sans", system-ui, sans-serif';
  ctx.fillText("El hilo es ese primer contacto con alguien que sepa acompañarte.", W / 2, H - 55);
  return cv;
}

export async function qrCanvas(p, size = 1024) {
  const cv = document.createElement("canvas"); cv.width = cv.height = size;
  drawQR(cv.getContext("2d"), profileUrl(p), 0, 0, size);
  return cv;
}

export function download(cv, name) {
  cv.toBlob((b) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }, "image/png");
}

const slug = (p) => profilePath(p).split("/").pop().replace(/-[A-Za-z0-9]+$/, "") || "perfil";

/** Arma el contenido del diálogo "Compartir". */
export function renderShare(box, p, { isOwner = false, toast = () => {} } = {}) {
  const url = profileUrl(p);
  const text = isOwner
    ? `Podés ver mi perfil y escribirme por WhatsApp en Red Ariadna, la red de salud mental de Paravachasca:`
    : `${p.nombre} (${p.categoriaLabel}) en Red Ariadna, Salud Mental Paravachasca:`;
  const enc = encodeURIComponent, tu = enc(url), tt = enc(text);
  const nets = [
    ["whatsapp", "WhatsApp", `https://wa.me/?text=${enc(text + " " + url)}`],
    ["facebook", "Facebook", `https://www.facebook.com/sharer/sharer.php?u=${tu}`],
    ["x", "X", `https://x.com/intent/post?text=${tt}&url=${tu}`],
    ["telegram", "Telegram", `https://t.me/share/url?url=${tu}&text=${tt}`],
    ["linkedin", "LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${tu}`],
    ["mail", "Email", `mailto:?subject=${enc(p.nombre + " · Red Ariadna")}&body=${enc(text + "\n\n" + url)}`]
  ];
  box.innerHTML = `
    <p class="share__who"><strong>${esc(p.nombre)}</strong><br><small>${esc(p.categoriaLabel)}${p.localidades.length ? " · " + esc(p.localidades.join(" · ")) : ""}</small></p>
    <div class="share__link">
      <input id="share-url" readonly value="${esc(url)}" aria-label="Link del perfil">
      <button type="button" class="btn btn-primary btn-sm" data-share-copy>Copiar</button>
    </div>
    <div class="share__nets">
      ${nets.map(([ic, label, href]) => `<a class="share__net share__net--${ic}" href="${esc(href)}" target="_blank" rel="noopener"><span><svg class="i" aria-hidden="true"><use href="#i-${ic}"/></svg></span>${label}</a>`).join("")}
      ${navigator.share ? `<button type="button" class="share__net" data-share-native><span><svg class="i" aria-hidden="true"><use href="#i-share"/></svg></span>Más…</button>` : ""}
    </div>
    <div class="share__qr">
      <canvas id="share-qr" width="440" height="440" aria-label="Código QR del perfil" role="img"></canvas>
      <div>
        <h3>Código QR</h3>
        <p class="field__hint">${isOwner ? "Imprimilo en tu consultorio, tarjetas o folletos: al escanearlo se abre tu perfil." : "Escanealo con otro teléfono para abrir el perfil."}</p>
        <div class="share__dl">
          <button type="button" class="btn btn-outline btn-sm" data-dl-qr>Descargar QR</button>
          <button type="button" class="btn btn-outline btn-sm" data-dl-card>${isOwner ? "Tarjeta para imprimir o historias" : "Descargar tarjeta"}</button>
        </div>
        ${isOwner ? `<p class="field__hint share__ig">Instagram: subí la tarjeta como historia y agregá el sticker de enlace con tu link.</p>` : ""}
      </div>
    </div>`;
  drawQR($q(box, "#share-qr").getContext("2d"), url, 0, 0, 440);
  box.onclick = async (e) => {
    if (e.target.closest("[data-share-copy]")) {
      try { await navigator.clipboard.writeText(url); toast("Link copiado"); }
      catch { const i = $q(box, "#share-url"); i.select(); document.execCommand?.("copy"); toast("Link copiado"); }
    } else if (e.target.closest("[data-share-native]")) {
      try { await navigator.share({ title: `${p.nombre} · Red Ariadna`, text, url }); } catch { /* cancelado */ }
    } else if (e.target.closest("[data-dl-qr]")) {
      download(await qrCanvas(p), `qr-ariadna-${slug(p)}.png`);
    } else if (e.target.closest("[data-dl-card]")) {
      const b = e.target.closest("button"); b.disabled = true;
      download(await cardCanvas(p), `tarjeta-ariadna-${slug(p)}.png`);
      b.disabled = false;
    }
  };
}

const $q = (root, sel) => root.querySelector(sel);

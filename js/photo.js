// ============================================================
// Foto de perfil: se elige, se encuadra (arrastrar + zoom) y se
// comprime en el navegador a 320×320 (≈20–40 KB). Se guarda en
// Firestore (colección "fotos"), sin costo de almacenamiento extra.
// ============================================================
const OUT = 320;          // tamaño final en px
const MAX_CHARS = 110000; // límite del texto base64 (las reglas aceptan hasta 120.000)

export function createPhotoPicker({ preview, input, zoom, zoomWrap, removeBtn, onError = () => {} }) {
  let img = null, z = 1, ox = 0, oy = 0;     // imagen, zoom y desplazamiento (en px de la vista)
  let state = { changed: false, removed: false, existingUrl: "" };
  const canvas = document.createElement("canvas");
  const VIEW = 224; canvas.width = canvas.height = VIEW;

  function baseScale() { return Math.max(VIEW / img.width, VIEW / img.height); }
  function clamp() {
    const s = baseScale() * z, w = img.width * s, h = img.height * s;
    const mx = Math.max(0, (w - VIEW) / 2), my = Math.max(0, (h - VIEW) / 2);
    ox = Math.min(mx, Math.max(-mx, ox)); oy = Math.min(my, Math.max(-my, oy));
  }
  function draw(ctx = canvas.getContext("2d"), size = VIEW) {
    const k = size / VIEW, s = baseScale() * z * k;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, size, size);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, size / 2 - (img.width * s) / 2 + ox * k, size / 2 - (img.height * s) / 2 + oy * k, img.width * s, img.height * s);
  }
  function showCanvas() {
    preview.querySelector("img")?.remove();
    if (!canvas.isConnected) preview.appendChild(canvas);
    clamp(); draw();
    zoomWrap.hidden = false; removeBtn.hidden = false;
  }

  async function load(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) return onError("Elegí un archivo de imagen (JPG, PNG, HEIC…).");
    if (file.size > 25 * 1024 * 1024) return onError("La imagen es muy pesada (máx. 25 MB).");
    try {
      img = await (window.createImageBitmap ? createImageBitmap(file, { imageOrientation: "from-image" }) : loadImg(file));
    } catch {
      try { img = await loadImg(file); } catch { return onError("No pudimos abrir esa imagen. Probá con una foto JPG o PNG."); }
    }
    z = 1; ox = 0; oy = 0; zoom.value = "1";
    state = { ...state, changed: true, removed: false };
    showCanvas();
  }
  function loadImg(file) {
    return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); });
  }

  input.addEventListener("change", () => { load(input.files?.[0]); input.value = ""; });
  zoom.addEventListener("input", () => { if (!img) return; z = +zoom.value; clamp(); draw(); });
  let drag = null;
  preview.addEventListener("pointerdown", (e) => { if (!img || !canvas.isConnected) return; drag = { x: e.clientX, y: e.clientY, ox, oy }; preview.setPointerCapture(e.pointerId); preview.classList.add("is-dragging"); });
  preview.addEventListener("pointermove", (e) => { if (!drag) return; const r = VIEW / preview.clientWidth; ox = drag.ox + (e.clientX - drag.x) * r; oy = drag.oy + (e.clientY - drag.y) * r; clamp(); draw(); });
  const end = () => { drag = null; preview.classList.remove("is-dragging"); };
  preview.addEventListener("pointerup", end); preview.addEventListener("pointercancel", end);
  removeBtn.addEventListener("click", () => {
    img = null; canvas.remove(); preview.querySelector("img")?.remove();
    state = { ...state, changed: false, removed: !!state.existingUrl };
    zoomWrap.hidden = true; removeBtn.hidden = true;
  });

  return {
    /** Prepara el selector al abrir el formulario. */
    reset({ url = "", initials = "?", color = "#3b7d69" } = {}) {
      img = null; canvas.remove(); preview.querySelector("img")?.remove();
      preview.style.background = color;
      preview.querySelector("span").textContent = initials;
      state = { changed: false, removed: false, existingUrl: url };
      zoomWrap.hidden = true; removeBtn.hidden = !url;
      if (url) { const i = document.createElement("img"); i.alt = ""; i.src = url; i.onerror = () => i.remove(); preview.appendChild(i); }
    },
    get changed() { return state.changed; },
    get removed() { return state.removed; },
    /** Devuelve la foto final como data URL JPEG que entra en el límite. */
    export() {
      if (!img) return "";
      const out = document.createElement("canvas"); out.width = out.height = OUT;
      draw(out.getContext("2d"), OUT);
      for (const q of [0.82, 0.72, 0.6, 0.5]) {
        const url = out.toDataURL("image/jpeg", q); // JPEG: lo leen todos los navegadores y la imagen para compartir
        if (url.length <= MAX_CHARS) return url;
      }
      return "";
    }
  };
}

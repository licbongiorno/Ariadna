// POST /api/notify → avisa a la administración por Telegram cuando hay una ficha nueva o un reporte.
// Se activa sólo si en Vercel están cargadas las variables TELEGRAM_BOT_TOKEN y TELEGRAM_CHAT_ID.
// No confía en lo que manda el navegador: comprueba en Firestore que la ficha exista.
import { getProfesional, SITE } from "./_lib/firestore.js";
import { profilePath } from "../js/utils.js";

const MOTIVOS = { datos: "Datos incorrectos", contacto: "El contacto no funciona", matricula: "Dudas sobre la matrícula", contenido: "Contenido inapropiado", otro: "Otro" };
const recent = new Map(); // límite simple por IP (por instancia)

function limited(ip) {
  const now = Date.now(), list = (recent.get(ip) || []).filter((t) => now - t < 10 * 60e3);
  list.push(now); recent.set(ip, list);
  return list.length > 5;
}

async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  let raw = ""; for await (const c of req) { raw += c; if (raw.length > 4000) break; }
  try { return JSON.parse(raw || "{}"); } catch { return {}; }
}

export async function sendTelegram(text, env = process.env) {
  const token = env.TELEGRAM_BOT_TOKEN, chat = env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return false;
  const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true })
  });
  return r.ok;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.statusCode = 405; return res.end(); }
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "?";
  const body = await readBody(req);
  const tipo = body.tipo, id = String(body.id || "");
  if (tipo === "busqueda") {
    // Sin ficha que comprobar: texto corto, sin links, y el mismo límite por IP.
    const limpio = (v, n) => String(v || "").replace(/\s+/g, " ").replace(/https?:\/\/\S+/gi, "[link]").trim().slice(0, n);
    const texto = limpio(body.texto, 300), filtros = limpio(body.filtros, 300);
    if (!texto || limited(ip)) { res.statusCode = 400; return res.end(); }
    const ok = await sendTelegram(`🔎 Alguien no encontró lo que buscaba\n\n“${texto}”${filtros ? `\nFiltros: ${filtros}` : ""}\n\nLo ves completo en el panel de administración.`).catch(() => false);
    res.statusCode = ok ? 200 : 202; return res.end(ok ? "ok" : "sin configurar");
  }
  if (!["ficha", "reporte"].includes(tipo) || !/^[A-Za-z0-9]{10,40}$/.test(id) || limited(ip)) { res.statusCode = 400; return res.end(); }
  try {
    const p = await getProfesional(id);
    if (!p) { res.statusCode = 404; return res.end(); }
    const link = SITE + profilePath(p);
    let text;
    if (tipo === "ficha") {
      // sólo fichas recién creadas (evita que se use para mandar avisos repetidos)
      if (!p.createdAt || Date.now() - p.createdAt > 15 * 60e3) { res.statusCode = 400; return res.end(); }
      text = `🧵 Nueva ficha en Red Ariadna\n\n${p.nombre}\n${p.categoriaLabel}${p.localidad ? " · " + p.localidad : ""}\nMatrícula: ${p.matricula || "—"}\n\n${link}\n\nRevisala y verificá la matrícula desde el panel de administración.`;
    } else {
      const motivo = MOTIVOS[body.motivo] || "Otro";
      const detalle = String(body.detalle || "").replace(/\s+/g, " ").trim().slice(0, 300);
      text = `⚠️ Nuevo reporte en Red Ariadna\n\nFicha: ${p.nombre}\nMotivo: ${motivo}${detalle ? `\nDetalle: “${detalle}”` : ""}\n\n${link}\n\nLo ves completo en el panel de administración.`;
    }
    const ok = await sendTelegram(text);
    res.statusCode = ok ? 200 : 202;
    res.end(ok ? "ok" : "sin configurar");
  } catch (e) {
    console.error(e); res.statusCode = 500; res.end();
  }
}

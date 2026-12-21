// GET /api/recordatorios → lo llama Vercel una vez por semana (ver "crons" en vercel.json).
// Manda a la administración, por Telegram, las fichas visibles que no se confirman hace 60 días
// o más, cada una con un WhatsApp listo para preguntarle al profesional si sigue tomando pacientes.
// Sólo responde a Vercel: con CRON_SECRET cargado exige esa clave; sin ella, el agente de Vercel Cron.
import { listProfesionales, SITE } from "./_lib/firestore.js";
import { sendTelegram } from "./notify.js";
import { diasSinConfirmar, primerNombre, whatsappTextLink } from "../js/utils.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const secret = process.env.CRON_SECRET;
  const auth = String(req.headers.authorization || "");
  const ua = String(req.headers["user-agent"] || "");
  if (secret ? auth !== `Bearer ${secret}` : !ua.startsWith("vercel-cron")) { res.statusCode = 401; return res.end(); }
  try {
    const viejas = (await listProfesionales())
      .filter((p) => p.activo && diasSinConfirmar(p) >= 60)
      .sort((a, b) => a.updatedAt - b.updatedAt);
    if (!viejas.length) { res.statusCode = 200; return res.end("nada para recordar"); }
    const host = SITE.replace(/^https?:\/\//, "");
    const lineas = viejas.slice(0, 15).map((p) => {
      const msg = `Hola ${primerNombre(p.nombre)}, te escribo de Red Ariadna. ¿Seguís tomando pacientes nuevos? Hace un tiempo que tu ficha no se actualiza: podés confirmarla con un toque entrando con tu cuenta en ${host} (botón “Soy profesional”). ¡Gracias!`;
      return `• ${p.nombre} (hace ${diasSinConfirmar(p)} días)\n${whatsappTextLink(p.whatsapp, msg)}`;
    });
    const resto = viejas.length > 15 ? `\n\n…y ${viejas.length - 15} más: las ves en el panel de administración.` : "";
    const ok = await sendTelegram(`🗓 Recordatorio semanal de Red Ariadna\n\n${viejas.length} ${viejas.length === 1 ? "ficha no se confirma" : "fichas no se confirman"} hace 60 días o más. Tocá cada link para preguntarles si siguen tomando pacientes:\n\n${lineas.join("\n\n")}${resto}`);
    res.statusCode = ok ? 200 : 202;
    res.end(ok ? "ok" : "telegram sin configurar");
  } catch (e) {
    console.error(e); res.statusCode = 500; res.end();
  }
}

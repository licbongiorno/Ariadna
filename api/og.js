// GET /og/<id>.png → imagen 1200×630 para la vista previa al compartir un perfil
import { ImageResponse } from "@vercel/og";
import { readFile } from "node:fs/promises";
import { getProfesional, getFoto } from "./_lib/firestore.js";

const fontSerif = readFile(new URL("./_fonts/DMSerifDisplay-Regular.ttf", import.meta.url));
const fontSans = readFile(new URL("./_fonts/DMSans-Regular.ttf", import.meta.url));
const fontSansBold = readFile(new URL("./_fonts/DMSans-SemiBold.ttf", import.meta.url));
const logo = readFile(new URL("../icons/logo.svg", import.meta.url)).then((b) => "data:image/svg+xml;base64," + b.toString("base64"));

const h = (type, style, ...children) => ({ type, props: { style: { display: "flex", ...style }, children: children.flat().filter((c) => c !== null && c !== false && c !== "") } });

export default async function handler(req, res) {
  const id = String(req.query?.id || "").replace(/\.png$/, "");
  let p = null;
  try { p = /^[A-Za-z0-9]{10,40}$/.test(id) ? await getProfesional(id) : null; } catch (e) { console.error(e); }
  if (!p || !p.activo) {
    res.statusCode = 302; res.setHeader("Location", "/icons/og-image.png"); res.setHeader("Cache-Control", "public, s-maxage=300"); return res.end();
  }
  const [serif, sans, sansBold, logoSrc, foto] = await Promise.all([fontSerif, fontSans, fontSansBold, logo, p.foto ? getFoto(p.id).catch(() => "") : ""]);
  const fotoSrc = /^data:image\/(jpeg|png);base64,/.test(foto) ? foto : "";
  const sub = [p.matricula ? `Mat. ${p.matricula}` : "", p.localidades.join(" · "), p.modalidades.online ? "Online" : ""].filter(Boolean).join("  ·  ");
  const nameSize = p.nombre.length > 28 ? 64 : p.nombre.length > 20 ? 76 : 88;
  const tags = [p.terapia, ...String(p.sintomas || "").split(/[,;]/)].map((t) => t.trim()).filter(Boolean).slice(0, 3);

  const tree = h("div", { width: "100%", height: "100%", background: "#f5f3ee", padding: "64px 72px", flexDirection: "column", justifyContent: "space-between", fontFamily: "DM Sans" },
    h("div", { alignItems: "center", gap: 22 },
      { type: "img", props: { src: logoSrc, width: 128, height: 74 } },
      h("div", { flexDirection: "column" },
        h("div", { fontFamily: "DM Serif Display", fontSize: 44, color: "#3b7d69", lineHeight: 1 }, "Red Ariadna"),
        h("div", { fontSize: 17, letterSpacing: 3, color: "#4f6762", marginTop: 8, fontWeight: 600 }, "SALUD MENTAL · VALLE DE PARAVACHASCA"))),
    h("div", { alignItems: "center", justifyContent: "space-between", gap: 40 },
    h("div", { flexDirection: "column", flex: 1 },
      h("div", { fontSize: 28, color: "#b86f4f", fontWeight: 600, letterSpacing: 2 }, p.categoriaLabel.toUpperCase()),
      h("div", { fontFamily: "DM Serif Display", fontSize: nameSize, color: "#1a2e2b", lineHeight: 1.05, marginTop: 10 }, p.nombre),
      sub ? h("div", { fontSize: 30, color: "#4f6762", marginTop: 16 }, sub) : null,
      tags.length ? h("div", { gap: 12, marginTop: 24, flexWrap: "wrap" }, tags.map((t) => h("div", { background: "#e6f1ec", color: "#2a6052", borderRadius: 999, padding: "8px 20px", fontSize: 24 }, t.length > 34 ? t.slice(0, 33) + "…" : t))) : null),
    fotoSrc ? { type: "img", props: { src: fotoSrc, width: 230, height: 230, style: { borderRadius: 999, border: "8px solid #fff", boxShadow: "0 10px 30px rgba(26,46,43,.18)" } } } : null),
    h("div", { alignItems: "center", justifyContent: "space-between" },
      h("div", { background: "#25d366", color: "#fff", borderRadius: 999, padding: "14px 30px", fontSize: 28, fontWeight: 600 }, "Escribile directo por WhatsApp"),
      h("div", { fontFamily: "DM Serif Display", fontSize: 26, color: "#b86f4f", fontStyle: "italic" }, "te acercamos el hilo.")));

  const img = new ImageResponse(tree, {
    width: 1200, height: 630,
    fonts: [
      { name: "DM Serif Display", data: serif, weight: 400, style: "normal" },
      { name: "DM Sans", data: sans, weight: 400, style: "normal" },
      { name: "DM Sans", data: sansBold, weight: 600, style: "normal" }
    ]
  });
  const buf = Buffer.from(await img.arrayBuffer());
  res.setHeader("Content-Type", "image/png");
  res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800");
  res.end(buf);
}

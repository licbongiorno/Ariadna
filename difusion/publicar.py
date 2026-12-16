#!/usr/bin/env python3
"""Publica una entrada de difusion/cola.json en Instagram (red.ariadna), en la
página de Facebook Red Ariadna y en la ficha de Google (sección Novedades).

Uso:  python3 difusion/publicar.py difusion/cola.json conoce-1 [instagram|facebook|google]
      (sin el último argumento publica en las tres)

Google se publica a través de un escenario de Make. Su dirección y su clave no
están en el repositorio (el sitio sirve estos archivos): se leen de las
variables GBP_HOOK y GBP_TOKEN. Sin ellas, Google se saltea con un aviso.

La clave de Meta no está en el código: el proxy del entorno la agrega a las
llamadas a graph.facebook.com. Las imágenes tienen que estar publicadas en el
sitio (Instagram las descarga desde una dirección pública y sólo acepta JPEG).
Una entrada con varias imágenes se publica como carrusel (máximo 10).
"""
import json, os, re, subprocess, sys, time

IG = "17841459545803320"            # Instagram red.ariadna
PAGE = "1457236040814114"           # Página de Facebook Red Ariadna
API = "https://graph.facebook.com/v21.0"


def call(method, path, data=None):
    cmd = ["curl", "-s", "-X", method, API + path]
    for k, v in (data or {}).items():
        cmd += ["--form-string", f"{k}={v}"]
    r = json.loads(subprocess.run(cmd, capture_output=True, text=True).stdout or "{}")
    if "error" in r:
        raise RuntimeError(f"{path}: {r['error'].get('message')}")
    return r


def crear(data, intentos=4):
    for k in range(intentos):
        try:
            return call("POST", f"/{IG}/media", data)["id"]
        except RuntimeError as e:  # a veces Instagram no logra descargar la imagen al primer intento
            if k == intentos - 1:
                raise
            print(f"  reintento {k + 1}: {e}", flush=True)
            time.sleep(45)


def esperar(cid):
    for _ in range(30):
        s = call("GET", f"/{cid}?fields=status_code")["status_code"]
        if s == "FINISHED":
            return
        if s in ("ERROR", "EXPIRED"):
            raise RuntimeError(f"contenedor {cid}: {s}")
        time.sleep(10)
    raise RuntimeError(f"contenedor {cid}: no terminó de procesarse")


def ya_publicado(texto):
    """Evita duplicados: compara el comienzo del texto con las últimas publicaciones."""
    inicio = texto.strip()[:60]
    data = call("GET", f"/{IG}/media?fields=caption,permalink&limit=25").get("data", [])
    return next((m["permalink"] for m in data if (m.get("caption") or "").strip()[:60] == inicio), None)


def publicar(item):
    """Instagram."""
    previo = ya_publicado(item["texto"])
    if previo:
        return previo, True
    imgs = item["imagenes"]
    if len(imgs) == 1:
        cid = crear({"image_url": imgs[0], "caption": item["texto"]})
    else:
        hijos = []
        for url in imgs[:10]:
            h = crear({"image_url": url, "is_carousel_item": "true"})
            esperar(h)
            hijos.append(h)
        cid = crear({"media_type": "CAROUSEL", "children": ",".join(hijos), "caption": item["texto"]})
    esperar(cid)
    mid = call("POST", f"/{IG}/media_publish", {"creation_id": cid})["id"]
    return call("GET", f"/{mid}?fields=permalink").get("permalink"), False


def fb_ya_publicado(texto):
    inicio = texto.strip()[:60]
    data = call("GET", f"/{PAGE}/posts?fields=message,permalink_url&limit=25").get("data", [])
    return next((m["permalink_url"] for m in data if (m.get("message") or "").strip()[:60] == inicio), None)


def publicar_facebook(item):
    """Página de Facebook: una foto, o varias fotos en una sola publicación."""
    previo = fb_ya_publicado(item["texto"])
    if previo:
        return previo, True
    imgs = item["imagenes"]
    if len(imgs) == 1:
        r = call("POST", f"/{PAGE}/photos", {"url": imgs[0], "message": item["texto"]})
        pid = r.get("post_id") or r["id"]
    else:
        fotos = [call("POST", f"/{PAGE}/photos", {"url": u, "published": "false"})["id"] for u in imgs]
        datos = {"message": item["texto"]}
        for i, f in enumerate(fotos):
            datos[f"attached_media[{i}]"] = json.dumps({"media_fbid": f})
        pid = call("POST", f"/{PAGE}/feed", datos)["id"]
    return call("GET", f"/{pid}?fields=permalink_url").get("permalink_url"), False


def google_texto(texto):
    """Adapta el texto de Instagram a Google: sin hashtags ni 'link en la bio', máx. 1500."""
    t = re.sub(r"(?m)^\s*(#\S+\s*)+$", "", texto)
    t = re.sub(r"\s*\(link en la bio\)", "", t)
    t = re.sub(r"\n{3,}", "\n\n", t).strip()
    return t if len(t) <= 1500 else t[:1490].rsplit(" ", 1)[0] + "…"


def google_url(texto):
    m = re.search(r"(?:https?://)?(?:www\.)?redariadna\.com\.ar(/[\w\-/]*)?", texto)
    return "https://www.redariadna.com.ar" + ((m.group(1) or "/") if m else "/")


def make(datos):
    hook, token = os.environ.get("GBP_HOOK"), os.environ.get("GBP_TOKEN")
    if not hook or not token:
        raise RuntimeError("faltan GBP_HOOK y GBP_TOKEN (dirección y clave del escenario de Make)")
    out = subprocess.run(["curl", "-s", "-m", "120", "-X", "POST", hook, "-H", "Content-Type: application/json",
                          "--data-binary", json.dumps(dict(datos, token=token))],
                         capture_output=True, text=True).stdout
    try:
        return json.loads(out)
    except ValueError:
        raise RuntimeError(f"respuesta inesperada de Make: {out[:200]}")


def publicar_google(item):
    """Ficha de Google: una sola imagen (la primera), el texto y un botón 'Más información'."""
    texto = google_texto(item["texto"])
    for p in make({"accion": "listar"}):
        if (p.get("summary") or "").strip()[:60] == texto[:60]:
            return p.get("searchUrl"), True
    r = make({"accion": "publicar", "title": item["id"], "summary": texto,
              "url": google_url(item["texto"]), "image": item["imagenes"][0]})
    if not r.get("name"):
        raise RuntimeError(f"Google no confirmó la publicación: {r}")
    return r.get("searchUrl"), False


if __name__ == "__main__":
    cola_path, item_id = sys.argv[1], sys.argv[2]
    destinos = sys.argv[3:] or ["instagram", "facebook", "google"]
    cola = json.load(open(cola_path))
    item = next(x for x in cola if x["id"] == item_id)
    error = False
    for nombre, fn in (("instagram", publicar), ("facebook", publicar_facebook), ("google", publicar_google)):
        if nombre not in destinos:
            continue
        try:  # si falla una red, las otras se publican igual
            link, repetido = fn(item)
            print(f"{nombre.upper()}: " + ("YA ESTABA PUBLICADO: " if repetido else "PUBLICADO: ") + str(link), flush=True)
        except Exception as e:
            error = True
            print(f"{nombre.upper()}: ERROR: {e}", flush=True)
    sys.exit(1 if error else 0)

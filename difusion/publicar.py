#!/usr/bin/env python3
"""Publica una entrada de difusion/cola.json en Instagram (red.ariadna), en la
página de Facebook Red Ariadna, en Threads (red.ariadna) y en la ficha de Google
(sección Novedades) y en la página de LinkedIn Red Ariadna.

Uso:  python3 difusion/publicar.py difusion/cola.json conoce-1 [instagram|facebook|threads|google|linkedin]
      (sin el último argumento publica en todas)

Las claves de Meta y de Threads no están en el código: el proxy del entorno las
agrega a las llamadas a graph.facebook.com y graph.threads.net.

Google se publica a través de un escenario de Make. Su dirección y su clave no
están en el repositorio (el sitio sirve estos archivos): se leen de las
variables GBP_HOOK y GBP_TOKEN. Sin ellas, Google se saltea con un aviso.

La página de LinkedIn Red Ariadna se publica igual, con otro escenario de Make
("Red Ariadna · LinkedIn"), cuya dirección y clave se leen de LI_HOOK y LI_TOKEN.

La clave de Meta no está en el código: el proxy del entorno la agrega a las
llamadas a graph.facebook.com. Las imágenes tienen que estar publicadas en el
sitio (Instagram las descarga desde una dirección pública y sólo acepta JPEG).
Una entrada con varias imágenes se publica como carrusel (máximo 10).
"""
import json, os, re, subprocess, sys, time

IG = "17841459545803320"            # Instagram red.ariadna
PAGE = "1457236040814114"           # Página de Facebook Red Ariadna
API = "https://graph.facebook.com/v21.0"
THREADS = "https://graph.threads.net/v1.0"


def call(method, path, data=None, base=API):
    cmd = ["curl", "-s", "-X", method, base + path]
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


def th(method, path, data=None):
    return call(method, path, data, base=THREADS)


def threads_texto(texto, limite=500):
    """Threads admite 500 caracteres: sin hashtags; si no entra, se recortan párrafos
    del medio y se conservan el primero, el link y la línea de crisis."""
    t = re.sub(r"(?m)^\s*(#\S+\s*)+$", "", texto)
    t = re.sub(r"\s*\(link en la bio\)", "", t)
    pars = [x.strip() for x in re.split(r"\n\s*\n", t) if x.strip()]
    if len("\n\n".join(pars)) <= limite:
        return "\n\n".join(pars)
    fijos = {0} | {i for i, x in enumerate(pars) if "0800" in x}
    con_link = [i for i, x in enumerate(pars) if "redariadna.com.ar" in x]
    if con_link:
        fijos.add(con_link[0])
    elegidos = set(fijos)
    for i, x in enumerate(pars):  # suma párrafos en orden mientras entren
        if i not in elegidos and len("\n\n".join(pars[j] for j in sorted(elegidos | {i}))) <= limite:
            elegidos.add(i)
    out = "\n\n".join(pars[j] for j in sorted(elegidos))
    return out if len(out) <= limite else out[:limite - 1].rsplit(" ", 1)[0] + "…"


def th_esperar(cid):
    for _ in range(30):
        s = th("GET", f"/{cid}?fields=status,error_message")
        if s.get("status") == "FINISHED":
            return
        if s.get("status") in ("ERROR", "EXPIRED"):
            raise RuntimeError(f"contenedor {cid}: {s.get('status')} {s.get('error_message', '')}")
        time.sleep(5)
    raise RuntimeError(f"contenedor {cid}: no terminó de procesarse")


def th_crear(data, intentos=4):
    for k in range(intentos):
        try:
            cid = th("POST", "/me/threads", data)["id"]
            th_esperar(cid)
            return cid
        except RuntimeError as e:
            if k == intentos - 1:
                raise
            print(f"  reintento {k + 1}: {e}", flush=True)
            time.sleep(30)


def publicar_threads(item):
    """Threads: una imagen o un carrusel (hasta 20), con el texto adaptado a 500 caracteres."""
    texto = threads_texto(item["texto"])
    previos = th("GET", "/me/threads?fields=text,permalink&limit=25").get("data", [])
    previo = next((m.get("permalink") for m in previos if (m.get("text") or "").strip()[:60] == texto[:60]), None)
    if previo:
        return previo, True
    imgs = item["imagenes"][:20]
    if len(imgs) == 1:
        cid = th_crear({"media_type": "IMAGE", "image_url": imgs[0], "text": texto})
    else:
        hijos = [th_crear({"media_type": "IMAGE", "image_url": u, "is_carousel_item": "true"}) for u in imgs]
        cid = th_crear({"media_type": "CAROUSEL", "children": ",".join(hijos), "text": texto})
    pid = th("POST", "/me/threads_publish", {"creation_id": cid})["id"]
    return th("GET", f"/{pid}?fields=permalink").get("permalink"), False


def google_texto(texto):
    """Adapta el texto de Instagram a Google: sin hashtags ni 'link en la bio', máx. 1500."""
    t = re.sub(r"(?m)^\s*(#\S+\s*)+$", "", texto)
    t = re.sub(r"\s*\(link en la bio\)", "", t)
    t = re.sub(r"\n{3,}", "\n\n", t).strip()
    return t if len(t) <= 1500 else t[:1490].rsplit(" ", 1)[0] + "…"


def google_url(texto):
    m = re.search(r"(?:https?://)?(?:www\.)?redariadna\.com\.ar(/[\w\-/]*)?", texto)
    return "https://www.redariadna.com.ar" + ((m.group(1) or "/") if m else "/")


def make(datos, hook_var="GBP_HOOK", token_var="GBP_TOKEN"):
    hook, token = os.environ.get(hook_var), os.environ.get(token_var)
    if not hook or not token:
        raise RuntimeError(f"faltan {hook_var} y {token_var} (dirección y clave del escenario de Make)")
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


def linkedin_plano(texto):
    """Texto de LinkedIn sin hashtags ni menciones de Instagram ni 'link en la bio'
    (sirve también para comparar con lo ya publicado)."""
    t = re.sub(r"(?m)^\s*(#\S+\s*)+$", "", texto)
    t = re.sub(r"\s*\(link en la bio\)", "", t)
    t = re.sub(r"\s+@[\w.]+", "", t)
    return re.sub(r"\n{3,}", "\n\n", t).strip()


def linkedin_texto(texto, limite=2900):
    """LinkedIn usa 'little text format': hay que escapar los símbolos reservados
    o corta el texto. Los hashtags del final se convierten en hashtags de LinkedIn."""
    tags = re.findall(r"#(\w+)", " ".join(re.findall(r"(?m)^\s*(?:#\S+\s*)+$", texto)))[:5]
    t = linkedin_plano(texto)
    if len(t) > limite:
        t = t[:limite - 1].rsplit(" ", 1)[0] + "…"
    t = re.sub(r"([\\|{}@\[\]()<>#*_~])", r"\\\1", t)
    if tags:
        t += "\n\n" + " ".join("{hashtag|\\#|%s}" % x for x in tags)
    return t


def publicar_linkedin(item):
    """Página de LinkedIn Red Ariadna (vía Make): la primera imagen y el texto adaptado."""
    li = lambda d: make(d, "LI_HOOK", "LI_TOKEN")
    inicio = linkedin_plano(item["texto"])[:60]
    for p in li({"accion": "listar"}):
        # LinkedIn devuelve el texto escapado: se quitan las barras para comparar
        if re.sub(r"\\(.)", r"\1", p.get("commentary") or "").strip()[:60] == inicio:
            return f"https://www.linkedin.com/feed/update/{p['id']}/", True
    r = li({"accion": "publicar", "title": item["id"], "alt": item.get("alt", "Red Ariadna"),
            "content": linkedin_texto(item["texto"]), "image": item["imagenes"][0]})
    if not r.get("id"):
        raise RuntimeError(f"LinkedIn no confirmó la publicación: {r}")
    return f"https://www.linkedin.com/feed/update/{r['id']}/", False


if __name__ == "__main__":
    cola_path, item_id = sys.argv[1], sys.argv[2]
    destinos = sys.argv[3:] or ["instagram", "facebook", "threads", "google", "linkedin"]
    cola = json.load(open(cola_path))
    item = next(x for x in cola if x["id"] == item_id)
    error = False
    for nombre, fn in (("instagram", publicar), ("facebook", publicar_facebook), ("threads", publicar_threads),
                     ("google", publicar_google), ("linkedin", publicar_linkedin)):
        if nombre not in destinos:
            continue
        try:  # si falla una red, las otras se publican igual
            link, repetido = fn(item)
            print(f"{nombre.upper()}: " + ("YA ESTABA PUBLICADO: " if repetido else "PUBLICADO: ") + str(link), flush=True)
        except Exception as e:
            error = True
            print(f"{nombre.upper()}: ERROR: {e}", flush=True)
    sys.exit(1 if error else 0)

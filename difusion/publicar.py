#!/usr/bin/env python3
"""Publica en Instagram (red.ariadna) una entrada de difusion/cola.json.

Uso:  python3 difusion/publicar.py difusion/cola.json conoce-1

La clave de Meta no está en el código: el proxy del entorno la agrega a las
llamadas a graph.facebook.com. Las imágenes tienen que estar publicadas en el
sitio (Instagram las descarga desde una dirección pública y sólo acepta JPEG).
Una entrada con varias imágenes se publica como carrusel (máximo 10).
"""
import json, subprocess, sys, time

IG = "17841459545803320"            # Instagram red.ariadna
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


if __name__ == "__main__":
    cola_path, item_id = sys.argv[1], sys.argv[2]
    cola = json.load(open(cola_path))
    item = next(x for x in cola if x["id"] == item_id)
    link, repetido = publicar(item)
    print(("YA ESTABA PUBLICADO: " if repetido else "PUBLICADO: ") + str(link))

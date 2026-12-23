# Presentaciones de profesionales ("Conocé a la red" / "Nuevos en la red")

- `presentados.json`: profesionales que ya salieron en un carrusel (id, nombre y carrusel). Así no se repite a nadie.
- `nuevos.mjs`: `node difusion/conoce/nuevos.mjs <carpeta>` lista los perfiles activos que todavía no se presentaron, guarda sus datos en `<carpeta>/nuevos.json` y baja sus fotos. Usar una carpeta fuera del repo: los datos crudos no se suben.
- `carrusel.py`: `python3 difusion/conoce/carrusel.py <datos.json> <carpeta> "Nuevos en la red" "Se sumaron<br>a la red"` arma la portada y una placa por persona (de a 7 por carrusel). `datos.json` se escribe a mano a partir de `nuevos.json`, corrigiendo mayúsculas, matrícula, teléfono y obras sociales.
- Renderizar: `node difusion/plantilla/render.cjs <carpeta>/carrusel.html <carpeta>`.
- Después de armarlo, sumar las personas a `presentados.json` y la entrada a `difusion/cola.json`.

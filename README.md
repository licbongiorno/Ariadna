# Ariadna · Red de Salud Mental Paravachasca

> *No te sacamos del laberinto, te acercamos el hilo.*

Directorio comunitario de profesionales de salud mental del Valle de Paravachasca (Alta Gracia, Anisacate, La Bolsa, Los Aromos y alrededores): psicología, psiquiatría, acompañamiento terapéutico, psicopedagogía y disciplinas afines. Las personas buscan, comparan y escriben directo por WhatsApp, **sin registrarse**.

Sitio: https://www.redariadna.com.ar/ (la dirección vieja ariadna-delta.vercel.app redirige sola)

## Qué incluye

- **Buscador inteligente**: todas las palabras, sin importar tildes ni mayúsculas, y con sinónimos ("niños" encuentra "infancia", "virtual" encuentra "online"). Filtros por profesión, modalidad, edad, formato y localidad, más atajos frecuentes (Ansiedad, Duelo, Apross…).
- **Página pública de cada profesional** (`/p/nombre-apellido-ID`): la genera el servidor, **aparece en Google** (con datos estructurados `ProfilePage` y `sitemap.xml` automático) y al compartirla en WhatsApp o redes muestra una **imagen propia** con nombre, profesión y localidad.
- **Páginas por profesión y zona** (`/psicologos/alta-gracia`, `/psiquiatras`, `/salud-mental/online`…): se generan solas con los profesionales cargados, entran al `sitemap.xml` cuando tienen al menos una persona y se enlazan desde el inicio ("Explorá por profesión y zona").
- **Foto de perfil gratis**: se recorta y achica en el celular (JPEG de ~10–60 KB) y se guarda en Firestore; la sirve `/foto/ID.jpg` con caché. No requiere Firebase Storage ni el plan pago.
- **"Acepta pacientes nuevos"**: cada profesional puede marcar "Sin turnos por ahora"; la ficha lo muestra y pasa al final del listado.
- **Guía "¿No sabés por dónde empezar?"**: 5 preguntas (para quién, qué pasa, cuánto afecta, qué ayuda imagina, cómo prefiere la atención) que puntúan las 7 profesiones y sugieren una principal y, si corresponde, otras para sumar, cada una con su botón para ver los resultados.
- **Sumate a la red** (`/sumate`): beneficios, pasos, preguntas frecuentes y **kit de difusión** con mensajes listos (colegas, colegios profesionales, comunidad), link de invitación personalizado y flyers con QR (historia y A4).
- **Sobre Ariadna** (`/sobre`): el mito del hilo, los valores de la red, quién la impulsa y contacto.
- **Compartir y QR**: WhatsApp, Facebook, X, Telegram, LinkedIn, email o copiar link; **código QR** con el logo y **tarjeta para imprimir o subir a historias**.
- **Hasta 3 lugares de atención** por profesional, con **sugerencias automáticas de direcciones** mientras se escribe, localidad que se completa sola, "usar mi ubicación", marcador ajustable, "Cómo llegar" (Google Maps y Waze) y link a la **ficha de Google Maps** con reseñas.
- **Vista mapa** con los consultorios y orden **"más cerca mío"** (la ubicación no se guarda en ningún lado).
- **Orden aleatorio estable por defecto**: nadie queda siempre último por su apellido.
- **Ficha completa** con link propio para compartir (`?id=…`), horarios, "1ª consulta sin cargo", "valor social", "emite factura", "consultorio accesible", "lengua de señas", botón **Llamar**, "Cómo llegar", redes y "Reportar".
- **Búsquedas compartibles**: los filtros quedan en la dirección (ej. `/?cat=Psiquiatra&localidad=Alta Gracia`) para difundir en redes.
- **"¿A quién consulto?"** (diferencias entre psicología, psiquiatría, AT y psicopedagogía) y **preguntas frecuentes**.
- **Guardados sin cuenta**: los favoritos y el nombre para el mensaje de WhatsApp quedan sólo en el dispositivo.
- **Ayuda urgente siempre visible**: barra superior y sección con líneas gratuitas 24 h.
- **Panel profesional** (con Google): crear, editar, pausar o eliminar la ficha, ver **visitas y contactos** (contador anónimo) y un **medidor de ficha completa** con consejos.
- **Administración**: reportes recibidos (con "Resolver"), fichas sin verificar, y edición o baja de cualquier ficha.
- **Privacidad y términos** (`privacidad.html`), página 404, `robots.txt`, `sitemap.xml` y datos estructurados para buscadores.
- **App instalable (PWA)**: Android, iOS y escritorio, funciona sin conexión, ícono propio y atajos.
- Accesible (teclado, lectores de pantalla, contraste, "reducir movimiento"), modo oscuro automático, botón "atrás" del celular que cierra ventanas, y animación de inicio con el hilo de Ariadna.

## Estructura

```
index.html             Página única (estructura, diálogos, íconos SVG)
css/styles.css         Estilos (paleta salvia, crema y terracota)
js/config.js           Firebase, profesiones, localidades
js/utils.js            Lógica pura: búsqueda, WhatsApp, URLs seguras, compatibilidad de datos
js/map.js              Leaflet bajo demanda y geocodificación
js/places.js           Sugerencias de direcciones (Photon / OpenStreetMap)
js/share.js            Compartir, código QR y tarjeta imprimible
js/photo.js            Recorte y compresión de la foto de perfil
js/seo.js              Profesiones y zonas para las páginas /psicologos/alta-gracia…
js/sumate.js           Kit de difusión: mensajes, invitación y flyers
sumate.html, sobre.html  Páginas "Sumate a la red" y "Sobre Ariadna" (css/paginas.css)
js/vendor/qrcode.mjs   Generador de QR (qrcode-generator, MIT, Kazuhiko Arase)
js/app.js              Interfaz y flujo de la aplicación
css/perfil.css         Estilos de la página pública de perfil
api/perfil.js          Página pública /p/… (función de Vercel)
api/og.js              Imagen para compartir /og/ID.png (@vercel/og)
api/sitemap.js         /sitemap.xml con perfiles y páginas por profesión/zona
api/listado.js         Páginas por profesión y zona
api/foto.js            Foto de perfil /foto/ID.jpg
api/_lib/              Lectura de Firestore por REST y plantilla del perfil
api/_fonts/            Tipografías DM Serif Display y DM Sans (licencia OFL)
llms.txt               Resumen del sitio para asistentes de IA
package.json           Sólo para las funciones de Vercel (@vercel/og)
sw.js                  Service worker (offline / instalación)
manifest.webmanifest   Datos de la app instalable
icons/                 Logo, íconos, imagen para redes (og-image.png)
firestore.rules        Reglas de seguridad de la base de datos
vercel.json            Encabezados de seguridad y caché
```

No hay paso de compilación: es HTML, CSS y JavaScript estándar. Las páginas `/p/…`, `/og/…` y `/sitemap.xml` son funciones de Vercel (carpeta `api/`) que Vercel publica solas. Para probar sólo el buscador localmente:

```bash
python3 -m http.server 8080
```

y abrir http://localhost:8080.

## Puesta en marcha (importante)

### 1. Publicar las reglas de Firestore ⚠️

El sitio publicado hoy **no muestra profesionales** porque Firestore rechaza la lectura ("Missing or insufficient permissions"). Hay que publicar `firestore.rules`:

- Consola de Firebase → **Firestore Database** → **Reglas** → pegar el contenido de `firestore.rules` → **Publicar**.
- O con la CLI: `firebase deploy --only firestore:rules`

Cada vez que cambie `firestore.rules` hay que volver a publicarlas **antes** de publicar la web. Las reglas dejan leer el directorio a cualquiera, pero sólo permiten que cada profesional cree o edite **sus** fichas, validan los datos, impiden que alguien se auto-verifique y protegen los reportes.

### 2. Dominio autorizado para el login

Firebase → **Authentication** → **Settings** → **Authorized domains**: agregar `www.redariadna.com.ar`, `redariadna.com.ar` y `ariadna-delta.vercel.app`.

### 3. Nombrar administradores

En Firestore crear la colección `admins` con un documento cuyo **ID sea el UID** de la persona (se ve en Authentication → Users). El contenido puede ser cualquier cosa, por ejemplo `{ nombre: "Admin" }`. No hay correos ni contraseñas en el código.

### 4. Aparecer en Google

- Entrar a [Google Search Console](https://search.google.com/search-console), agregar la propiedad `https://www.redariadna.com.ar/` (verificación por etiqueta HTML o archivo) y enviar el sitemap `https://www.redariadna.com.ar/sitemap.xml`. El sitemap se actualiza solo con cada ficha nueva.
- **Bing Webmaster Tools** (bing.com/webmasters): importar el sitio desde Search Console con un clic. Bing alimenta a Copilot y, en parte, a ChatGPT.
- **Perfil de Empresa de Google de la red**: "Red Ariadna", categoría *Organización sin ánimo de lucro*, zona de servicio en el valle y sin dirección visible. Se puede copiar a **Bing Places** (bingplaces.com → importar desde Google).
- **Datos de la organización**: `index.html` y `sobre.html` llevan datos estructurados `NGO` con el mismo `@id` (`https://www.redariadna.com.ar/#organizacion`). `sameAs` y `hasMap` apuntan a la ficha de Google (`https://maps.google.com/?cid=8655420327436228025`); el Instagram (`https://www.instagram.com/red.ariadna/`) también está en `"sameAs"`; otras redes se suman ahí, en ambos archivos.
- **`difusion/`**: publicaciones de Instagram. `instagram/` guarda las imágenes (JPEG; tienen que estar publicadas en el sitio porque la API de Instagram las descarga desde una dirección pública), `cola.json` las publicaciones programadas y `publicar.py` las publica en Instagram, en la página de Facebook, en Threads, en la ficha de Google y en la página de LinkedIn (`python3 difusion/publicar.py difusion/cola.json conoce-1`; se puede agregar `instagram`, `facebook`, `threads`, `google` o `linkedin` para publicar en una sola). En Threads y Google el texto se adapta solo (sin hashtags; Threads admite 500 caracteres). Google se publica a través de un escenario de Make ("Red Ariadna · Ficha de Google"), cuya dirección y clave se leen de las variables `GBP_HOOK` y `GBP_TOKEN`; LinkedIn, por otro escenario ("Red Ariadna · LinkedIn"), con `LI_HOOK` y `LI_TOKEN`. En LinkedIn va la primera imagen y el texto sin menciones de Instagram, con los símbolos escapados que pide su formato. `plantilla/posts.html` es el diseño de las publicaciones (una `.p` de 1080×1350 por placa, con las clases de color `crema`, `verde`, `terra` y `urg`) y `plantilla/render.cjs` las pasa a JPEG (`node difusion/plantilla/render.cjs archivo.html carpeta-salida`). Ni las claves de Meta y Threads ni la de Make están en el repositorio.
- **`llms.txt`**: resumen del sitio pensado para asistentes de IA (ChatGPT, Claude, Gemini, Perplexity). Actualizarlo si cambian las secciones o los artículos.
- Cada profesional puede, además, crear o reclamar su **Perfil de Empresa de Google** (google.com/business), poner su link de Ariadna como sitio web y pegar el link de Google Maps en su ficha. El panel "Mi espacio" lo explica paso a paso.

### 5. Datos de la versión anterior

- Las fichas existentes **siguen funcionando** sin migración (se leen los campos viejos `modalidad`, `obras`, `direcciones`, etc.). Al editarlas se guardan en el formato nuevo.
- La colección `users` de la versión anterior guardaba nombre y **motivo de consulta** de pacientes en la nube. Son datos de salud sensibles (Ley 25.326): la nueva versión ya no los usa y se recomienda **borrar esa colección**.

## Cambios respecto de la versión anterior

**Errores corregidos**
- El directorio no cargaba para nadie (reglas de Firestore) y quedaba en "Cargando…" para siempre. Ahora hay reglas, mensaje de error claro y botón "Reintentar".
- Los botones de WhatsApp no funcionaban con números cargados como `3547 15 123456`: wa.me exige `549…`. Ahora se normalizan solos (también los viejos).
- Inyección de código (XSS): cualquier texto de una ficha se insertaba como HTML. Ahora todo se escapa y los links sólo aceptan `http/https`.
- Cualquier persona podía darse el rol "profesional" o editar fichas ajenas si las reglas eran laxas; el admin dependía de un correo de ejemplo (`tu_correo@gmail.com`).
- Al entrar como "Paciente", una cuenta profesional perdía su rol.
- Editar una ficha sin obras sociales mostraba "undefined".
- El mapa del formulario no tenía la atribución obligatoria de OpenStreetMap.
- El loader bloqueaba 1,5 s cada visita; ahora la animación termina cuando cargan los datos y nunca supera 3,5 s.
- Había tres copias del sitio (raíz, `14/` y `15/`) y logos de 700 KB autotrazados; ahora hay una sola versión y un logo vectorial de 2 KB (las versiones anteriores siguen en el historial de git).

**Privacidad**: quienes buscan ya no necesitan cuenta, y no se guarda ningún dato de salud en la nube.

---

Diseño y desarrollo web: **Lic. Nicolás Bongiorno**

## Avisos por Telegram (fichas nuevas y reportes)

La función `api/notify.js` manda un mensaje a Telegram cada vez que alguien publica una ficha nueva o envía un reporte.
Se activa cargando dos variables en Vercel (proyecto → Settings → Environment Variables) y volviendo a publicar:

- `TELEGRAM_BOT_TOKEN`: el token que da @BotFather al crear el bot.
- `TELEGRAM_CHAT_ID`: el número de tu chat con el bot (se ve en `https://api.telegram.org/bot<TOKEN>/getUpdates` después de mandarle un mensaje).

Sin esas variables la web funciona igual y simplemente no avisa.

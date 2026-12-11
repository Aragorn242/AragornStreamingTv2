# Plataformas de video con embed

El reproductor detecta automáticamente el tipo de enlace: si es un archivo directo
usa `<video>` (con progreso guardado), y si es de una plataforma usa `<iframe>`.

## Soportadas (probadas)

| Plataforma | Enlace que podés pegar | Notas |
|---|---|---|
| **YouTube** | `youtube.com/watch?v=...`, `youtu.be/...`, `/shorts/...`, `/live/...` | Usa `youtube-nocookie`, sin cookies de rastreo |
| **Vimeo** | `vimeo.com/123456789` | Con `dnt=1` (no rastrea) |
| **Dailymotion** | `dailymotion.com/video/x8abc12` | |
| **Internet Archive** | `archive.org/details/...` | Ideal para dominio público |
| **Streamable** | `streamable.com/abc123` | Clips cortos |
| **Twitch** | `twitch.tv/videos/123...` o `twitch.tv/canal` | Requiere el dominio correcto (`parent`) |
| **Odysee** | `odysee.com/@canal:1/video` | |
| **Rumble** | `rumble.com/v2abc12-...html` | |
| **Bunny Stream** | `iframe.mediadelivery.net/embed/...` | Pago, sin límite de ancho de banda |
| **Cloudflare Stream** | `customer-xxx.cloudflarestream.com/...` | Pago, buen rendimiento |
| **Google Drive** | `drive.google.com/file/d/.../view` | El archivo debe estar como "cualquiera con el enlace" |
| **Facebook** | `facebook.com/.../videos/...` | Fallla si el video es privado |
| **TikTok** | `tiktok.com/@user/video/123...` | Vertical, se ve con barras |
| **Archivo directo** | cualquier `.mp4`, `.webm`, `.ogg`, `.m4v`, `.mov` | Este sí guarda progreso |

## Cómo se usa

En el panel: **Capítulos → Nuevo capítulo** (o editar uno existente).
En el campo de URL pegás el enlace. Aparece una **vista previa automática** con
el nombre de la plataforma detectada, así sabés al instante si va a funcionar.

## Diferencia importante

| | Archivo directo (MP4/WebM) | Plataforma (iframe) |
|---|---|---|
| Reproductor | Nativo del navegador | El de la plataforma |
| Guarda progreso | ✅ Sí | ❌ No |
| "Continuar viendo" | ✅ Sí | ❌ No |
| Siguiente capítulo automático | ✅ Sí | ❌ No |
| Calidad | La del archivo | La que ofrece la plataforma |

**No se puede leer el tiempo de reproducción de un iframe externo** por seguridad
del navegador (política de mismo origen). Por eso el progreso solo funciona con
archivos propios.

## Plataformas que NO funcionan

Estas bloquean el embed o lo limitan a dominios autorizados:

- **Netflix, Disney+, Max, Prime Video, Crunchyroll, Star+** — tienen DRM y
  prohíben explícitamente el embed. No hay forma técnica de hacerlo.
- **Mega.nz** — no ofrece reproductor embebible.
- **Google Photos** — no permite embed de video.
- **Instagram** — el embed de video es inestable y suele fallar.

Para contenido de esas plataformas la única opción legal es enlazar al sitio
oficial (como ya hace el bloque "Ver en Crunchyroll / Netflix" del código viejo),
o usar un servicio propio de video.

## Servicios propios recomendados

Si querés subir tu propio contenido y que se vea bien:

| Servicio | Costo | Ventaja |
|---|---|---|
| **Supabase Storage** (bucket `videos`) | Incluido en tu plan | Ya está configurado, sin límites de reproducción |
| **Bunny Stream** | ~$1/mes por 100 GB | Sin límite de ancho de banda, muy rápido |
| **Cloudflare Stream** | $5 por 1000 min | Excelente calidad y analytics |
| **Internet Archive** | Gratis | Perfecto para material de dominio público |

## Aviso legal

Usar el embed de una plataforma no te da derechos sobre el contenido. Solo podés
mostrar material propio, con licencia libre (Creative Commons, dominio público)
o con autorización expresa del titular. Insertar películas o series comerciales
infringe derechos de autor aunque el reproductor sea de YouTube.

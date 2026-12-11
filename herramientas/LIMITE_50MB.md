# El límite de 50 MB de Supabase (y cómo resolverlo)

## El problema

Supabase Storage tiene un límite **por archivo** que se configura en el proyecto.
En tu proyecto está en:

```
fileSizeLimit: 52428800  →  50 MB
```

Ese es el valor por defecto del **plan gratuito**. Cuando intentás subir algo más
grande, el servidor responde:

```
The object exceeded the maximum allowed size
```

## Lo que ya arreglé en el panel

1. **Avisa el límite real** (50 MB) en vez de 500 MB
2. **Detecta el peso antes de subir** y te dice si entra o no
3. **Lee la duración del video** y calcula si es posible comprimirlo
4. **Ajusta el bitrate automáticamente** para que entre en el límite
5. **Bloquea el guardado** si el archivo sigue siendo muy grande, con un mensaje claro

Ejemplo real de lo que ves ahora:

```
muestra_grande.mp4        57.9 MB · supera el límite de 50 MB — hay que comprimir
1920×1080 · 30 s · ✓ entra en el límite comprimido (~45 MB a ~11187 kbps)
[Calidad alta (1080p)]  [Comprimir ahora]   ← botón naranja pulsando
```

Y al comprimir: `✅ 57.9 MB → 9.6 MB (83% menos)`

## La cuenta que importa

Para que un video entre en 50 MB hay un límite físico de duración:

| Duración | Bitrate disponible | ¿Viable en 50 MB? |
|---|---|---|
| 2 min | 2700 kbps | ✅ sí, buena calidad |
| 5 min | 1000 kbps | ✅ sí, calidad aceptable |
| 10 min | 450 kbps | ⚠️ sí, calidad media-baja |
| 20 min | 165 kbps | ❌ no (queda en ~57 MB) |
| 30 min | 71 kbps | ❌ no (queda en ~86 MB) |
| 60 min | negativo | ❌ imposible |

**Conclusión: en 50 MB entran videos de hasta ~10-15 minutos**, y con calidad
decente hasta 5. Un capítulo de 24 minutos o una película no entran, punto.

---

# Las 4 soluciones reales

## Opción A — Aumentar el límite del proyecto (1 minuto)

Si solo necesitás un poco más (200-500 MB):

1. Andá a https://supabase.com/dashboard/project/jouwbldiswtpkbpnpdsl/settings/storage
2. Buscá **"Upload file size limit"** o **"Global file size limit"**
3. Cambialo a **500 MB** (o lo que necesites)
4. **Save**
5. Actualizá `js/supabase-config.js`: poné `MAX_VIDEO_MB: 500` y `STORAGE_FILE_LIMIT_MB: 500`

> ⚠️ Pero ojo con esto: el plan gratuito tiene **1 GB de almacenamiento total**.
> Subir un video de 500 MB te deja sin espacio para nada más. Y si lo superás,
> Supabase empieza a cobrar.

**Cuándo sirve:** pocos videos, cortos.

---

## Opción B — Usar un servicio de video externo (RECOMENDADO)

Subís el video a un servicio especializado y en tu web solo pegás la **URL**.
No gasta tu cuota de Supabase y la reproducción es mejor (adaptive streaming).

| Servicio | Costo | Límite por archivo | Ventaja |
|---|---|---|---|
| **Bunny Stream** | ~$1/mes por 100 GB | 30 GB | Sin límite de ancho de banda, CDN global |
| **Cloudflare Stream** | $5 por 1000 min | 30 GB | Excelente calidad, encoding automático |
| **Internet Archive** | Gratis | 4 GB | Solo material libre / dominio público |
| **YouTube (no listado)** | Gratis | 12 h | Fácil, pero con anuncios y marca de YouTube |
| **Vimeo** | Gratis (limitado) | 500 MB/semana | Sin anuncios en algunos planes |

### Cómo se hace con Bunny Stream (el más barato)

1. Creá una cuenta en <https://bunny.net> (~$1/mes mínimo)
2. **Stream → Add Video Library**
3. Subí tu video desde ahí (acepta archivos enormes)
4. Copiá la URL del embed: `https://iframe.mediadeliivery.net/embed/12345/abc-def`
5. En tu panel: **Capítulos → Nuevo capítulo → pegar esa URL**

El reproductor ya la detecta automáticamente. **Es la solución que te conviene**
si vas a tener capítulos de 20+ minutos.

---

## Opción C — Comprimir agresivamente (solo para videos cortos)

Si tu video dura menos de 15 minutos:

```bash
python comprimir_video.py capitulo.mp4 --calidad ligera --resolucion 480
```

O desde el panel con calidad **480p**.

Escala de referencia con el límite de 50 MB:

| Duración | Resolución recomendada | Calidad |
|---|---|---|
| < 3 min | 1080p | muy buena |
| 3-8 min | 720p | buena |
| 8-15 min | 480p | aceptable |
| > 15 min | ❌ usar Opción B | — |

---

## Opción D — Partir el video en partes

Si el video es largo pero no querés pagar nada:

```bash
# Divide en trozos de 10 minutos
ffmpeg -i pelicula.mp4 -c copy -f segment -segment_time 600 -reset_timestamps 1 parte_%03d.mp4
```

Después subís cada parte como un "capítulo" distinto. Queda feo de usar, pero
funciona sin gastar.

---

# Mi recomendación concreta

**Para tu caso (videos de 500 MB):** usá **Bunny Stream** (Opción B).

- Cuesta ~$1/mes (menos que un café)
- Subís videos de hasta 30 GB sin comprimir
- No toca tu cuota de Supabase
- La reproducción es más fluida que un MP4 propio, porque hace streaming adaptativo
- Ya funciona con el reproductor que tenés

**Si no querés gastar nada:** comprimí a 480p y mantené los videos por debajo
de 10 minutos, o usá YouTube no listado.

---

# Estado actual de tu proyecto

| Dato | Valor |
|---|---|
| Límite por archivo | 50 MB |
| Almacenamiento total (free) | 1 GB |
| Límite configurado en el panel | Ahora coincide: 50 MB |
| Compresión en el panel | ✅ Funciona (probada: 57.9 → 9.6 MB) |
| Script ffmpeg | ✅ Incluido en `herramientas/` |

Para cambiar el límite necesitás hacerlo vos desde el dashboard de Supabase:
https://supabase.com/dashboard/project/jouwbldiswtpkbpnpdsl/settings/storage

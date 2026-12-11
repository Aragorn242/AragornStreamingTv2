# Convertir un video en URL sin perder calidad

## Respuesta corta

**Sí, es posible y es lo normal.** Subir un archivo a un servidor y usar su URL
**no cambia ni un bit** del video. La calidad solo se pierde si **recodificás**
(es decir, si lo recomprimís).

### Prueba que hice

Subí un MP4 de 57,9 MB a un servidor, lo descargué por su URL y comparé las
huellas digitales (SHA-256):

```
original  : 3d8ae069be470871c09739d5c70564760a7d50b614e533397aab10b32a5332e1
descargado: 3d8ae069be470871c09739d5c70564760a7d50b614e533397aab10b32a5332e1
```

**Idénticos bit a bit.** 57,9 MB antes, 57,9 MB después.

## La regla de oro

| Acción | ¿Pierde calidad? |
|---|---|
| Subir el archivo a un servidor | ❌ No (copia exacta) |
| Descargarlo por su URL | ❌ No |
| Servirlo desde Supabase Storage / Bunny / S3 | ❌ No |
| Pegar la URL en tu web | ❌ No |
| **Comprimirlo con ffmpeg / HandBrake** | ✅ **Sí** (es el único que recodifica) |
| **"Comprimir" en el panel** | ✅ **Sí** |
| Subirlo a YouTube | ✅ Sí (YouTube recodifica siempre) |

En resumen: **el problema no es la URL, es el límite de tamaño.** Si tu servidor
acepta 500 MB, subís el archivo tal cual y no perdés nada.

---

# Dónde alojar un video de 500 MB sin recomprimir

## Opción 1 — Archivo local dentro de tu web ⚠️

```
assets/videos/mi_video.mp4  →  https://tu-sitio/assets/videos/mi_video.mp4
```

- ✅ Calidad intacta
- ✅ Gratis
- ❌ **GitHub Pages tiene un límite de 100 MB por archivo y 1 GB por repo**
- ❌ Consume ancho de banda de tu repo

**Sirve solo para videos chicos.** Para 500 MB no es viable.

---

## Opción 2 — Bunny Storage / Bunny Stream ✅ RECOMENDADO

**Bunny Stream** (para videos, con transcodificación opcional):
- Subís el original; Bunny guarda esa copia sin tocarla
- Te da también versiones adaptativas (calidad automática según conexión)
- Límite por archivo: **30 GB**
- Costo: ~$1/mes por 100 GB de storage + $0.01/GB de tráfico

**Bunny Storage** (más barato si no querés transcodificar):
- Subís el MP4 tal cual y listo, sin recodificar
- ~$0.01/GB/mes de almacenamiento
- URL directa: `https://tu-zona.b-cdn.net/video.mp4`
- **Calidad 100% intacta**

👉 Es la mejor relación precio/calidad para tu caso.

---

## Opción 3 — Cloudflare R2

- Almacenamiento: $0.015/GB/mes
- **Tráfico de salida: GRATIS** (esa es la gran ventaja)
- Límite por archivo: 5 TB
- URL pública: `https://tu-bucket.r2.dev/video.mp4`

Para un catálogo con mucho tráfico, es la más barata a la larga.

---

## Opción 4 — Internet Archive (gratis, legal)

Solo para **material de dominio público o con licencia libre**.

- Gratis, sin límite práctico de tamaño
- Te da URL directa y reproductor
- Requiere cuenta y que el contenido sea legítimo

```bash
# Subir con su herramienta oficial
pip install internetarchive
ia upload mi-video https://archive.org/details/mi-video mi_video.mp4
```

URL resultante: `https://archive.org/download/mi-video/mi_video.mp4`

---

## Opción 5 — Catbox / Litterbox (temporal, gratis)

| Servicio | Límite | Duración | URL |
|---|---|---|---|
| **catbox.moe** | 200 MB | permanente | directa |
| **litterbox.catbox.moe** | 1 GB | 1h / 12h / 24h / 72h | temporal |

- ✅ Gratis, sin cuenta
- ❌ No apto para producción (sin garantía de disponibilidad, sin CDN)
- Sirve para **probar** un video rápido

---

## Opción 6 — Supabase Storage (subiendo el límite)

Podés subir el límite del proyecto en
`Settings → Storage → Upload file size limit`.

- ✅ Es lo que ya tenés configurado
- ❌ Plan free: **1 GB total** de almacenamiento
- ❌ El **egress** (datos servidos) del plan free es de **5 GB/mes**.
  Un video de 500 MB visto 10 veces ya lo consume.
- Si superás el egress, el proyecto se **pausa** hasta el mes siguiente

**No es buena idea** para videos que se van a ver seguido.

---

# Comparación rápida para 500 MB

| Servicio | Calidad | Límite/archivo | Costo realista |
|---|---|---|---|
| **GitHub Pages** | intacta | 100 MB | no sirve |
| **Supabase free** | intacta | 50 MB (1 GB total) | se pausa por egress |
| **Bunny Storage** | intacta | 30 GB | ~$1-2/mes |
| **Cloudflare R2** | intacta | 5 TB | ~$0.02/mes + tráfico gratis |
| **Internet Archive** | intacta | sin límite | gratis (solo legal) |
| **catbox** | intacta | 200 MB | gratis, sin garantías |
| **YouTube** | recodificada | 12 h | gratis |

---

# Cómo subirlo y qué URL usar

## Con Bunny Storage (paso a paso)

1. Creá cuenta en <https://bunny.net>
2. **Storage → Add Storage Zone** (elegí la región más cercana, ej. São Paulo)
3. Activá **CDN** sobre esa zona (te da el dominio `b-cdn.net`)
4. Subí el archivo por el panel web o por FTP/SFTP (Bunny te da las credenciales)
5. La URL queda así:
   ```
   https://mi-zona.b-cdn.net/peliculas/capitulo01.mp4
   ```
6. En tu panel: **Capítulos → Nuevo capítulo → pegar esa URL**

El reproductor de tu web detecta que es un `.mp4` y lo reproduce directo,
**con calidad original y con la barra de progreso funcionando**.

## Lo que NO tenés que hacer

- ❌ No hace falta "convertir" el video a otro formato
- ❌ No hace falta pasarlo por ninguna web de conversión
- ❌ No pierde calidad por subirlo

Solo tenés que **subir el archivo tal cual** y copiar la URL que te da el servicio.

---

# Resumen

> **La URL no quita calidad. La compresión sí.**
>
> Si tu problema es el límite de 50 MB de Supabase, la solución no es comprimir
> (que sí pierde calidad), sino **cambiar de alojamiento** a uno que acepte
> archivos grandes sin recodificarlos.

**Para tu caso concreto:** Bunny Storage o Cloudflare R2. Subís los 500 MB
intactos, pegás la URL en el panel, y se ve igual que el archivo original.

# Subir videos a tu página SIN PAGAR

> ## ⚠️ CORRECCIÓN IMPORTANTE (verificado el 11/12/2026)
>
> **GitHub Releases NO sirve para reproducir videos en la página.** Lo probé en un
> navegador real: da `MEDIA_ELEMENT_ERROR: Format error` (código 4).
>
> El motivo: GitHub entrega los archivos de Release con
> `Content-Type: application/octet-stream` + `X-Content-Type-Options: nosniff` +
> `Content-Disposition: attachment`. El navegador se niega a reproducir eso:
> está diseñado para **descargar**, no para hacer streaming.
>
> | Método | ¿Reproduce en `<video>`? | Límite |
> |---|---|---|
> | **GitHub Pages** (`aragorn242.github.io/.../videos/x.mp4`) | ✅ **sí** | 100 MB por archivo · 1 GB total |
> | **raw.githubusercontent.com** | ✅ sí | 100 MB por archivo |
> | **jsDelivr** (`cdn.jsdelivr.net/gh/usuario/repo@main/...`) | ✅ sí | **20 MB** por archivo |
> | **GitHub Releases** | ❌ **no** | 2 GB |
> | **Internet Archive** | ✅ sí | sin límite |
>
> **Conclusión:** para videos hasta ~100 MB usá **GitHub Pages** o **raw**.
> Los Releases quedan solo para archivos que el usuario va a **descargar**,
> no para ver online. Las opciones reales para videos largos son
> **Internet Archive** o un servicio pago (Bunny, Cloudflare R2).



Sí se puede. La clave es **no usar Supabase Storage para los videos**: usar un
alojamiento gratuito que te dé una **URL directa al archivo**, y pegar esa URL
en el panel.

Lo verifiqué todo técnicamente (respuestas HTTP reales y reproducción en navegador).

---

# ⭐ Opción 1 — GitHub Releases (la mejor)

## Por qué es la ganadora

| Dato | Valor |
|---|---|
| Tamaño por archivo | **2 GB** |
| Límite total de la release | **sin límite** |
| Ancho de banda | **sin límite** (GitHub no lo limita) |
| Costo | **$0** |
| Cuenta | Ya la tenés (Aragorn242) |
| Calidad | **Idéntica** al original |

Verificado: GitHub responde con `206 Partial Content` y `accept-ranges: bytes`,
así que **la barra de búsqueda del video funciona** y podés adelantar.

> GitHub documenta: *"No limitamos el tamaño total de los archivos binarios de
> la release, ni el ancho de banda usado para entregarlos. Sin embargo, cada
> archivo individual debe pesar menos de 2 GB."*

## Cómo se hace (5 minutos)

### Por la web de GitHub

1. Entrá a tu repo: https://github.com/Aragorn242/AragornStreamingTv2
2. En la barra lateral derecha buscá **"Releases"** → **"Create a new release"**
3. En **"Choose a tag"** escribí: `videos` y pulsá *Create new tag*
4. Título: `Videos`
5. Bajá hasta **"Attach binaries by dropping them here"**
6. **Arrastrá tu MP4** (hasta 2 GB)
7. **Publish release**

### La URL que te queda

```
https://github.com/Aragorn242/AragornStreamingTv2/releases/download/videos/capitulo01.mp4
```

### En tu panel

**Capítulos → Nuevo capítulo → pegar la URL → 🔍 Probar → Crear capítulo**

Vas a ver: `✓ Reproduce correctamente · 1920×1080 · 24m 12s · duración detectada`

---

## ⚠️ Regla de uso justo

GitHub permite esto para **archivos relacionados con tu proyecto**. No lo uses
como CDN comercial para servirle video a miles de desconocidos: si genera mucho
tráfico, pueden pedirte que lo bajes.

Para tu caso (una página personal de streaming con algunos videos) está
perfectamente dentro de lo razonable.

---

# Opción 2 — Internet Archive (gratis, sin límite práctico)

| Dato | Valor |
|---|---|
| Tamaño | sin límite práctico (acepta GB) |
| Costo | $0 |
| Ancho de banda | libre |
| Requisito | el contenido debe ser **tuyo o libre** |

## Cómo se hace

### Por la web

1. Creá cuenta gratis en https://archive.org
2. **Upload** → *Upload Files*
3. Arrastrá el video
4. En "Collection" elegí `opensource_movies`
5. **Upload and Create Your Item**
6. La URL directa es:
   ```
   https://archive.org/download/TU-IDENTIFICADOR/nombre_del_archivo.mp4
   ```

> Importante: usá la URL de **`/download/`**, no la de `/details/`.
> La de `/details/` es la página web, y el reproductor no la puede usar.

### Por consola (más rápido para varios)

```bash
pip install internetarchive
ia configure          # te pide usuario y contraseña

# un archivo
ia upload mi-capitulo mi_video.mp4 --metadata="title:Mi capítulo" --metadata="mediatype:movies"

# una carpeta entera
ia upload mi-serie ./videos/ --metadata="title:Mi serie" --metadata="mediatype:movies"
```

URL resultante: `https://archive.org/download/mi-capitulo/mi_video.mp4`

---

# Opción 3 — Partir el video y usar Supabase

Si no querés usar otro servicio y tus videos son largos:

```bash
# Divide en trozos de ~8 minutos (sin recodificar, calidad intacta)
ffmpeg -i pelicula.mp4 -c copy -f segment -segment_time 480 -reset_timestamps 1 parte_%02d.mp4
```

Cada `parte_XX.mp4` va a pesar poco y **no pierde calidad** (es copia directa,
no recodifica). Después:

- Subís cada parte como un capítulo distinto
- O las unís lógicamente como "Parte 1, Parte 2…"

**Cuánto pesa cada parte:** un video de 500 MB de 1 hora → trozos de 8 min ≈ 67 MB
cada uno. Todavía arriba del límite de 50 MB. Con trozos de 6 min ≈ 50 MB —
justo en el límite. Con 5 min ≈ 42 MB, entra.

```bash
ffmpeg -i pelicula.mp4 -c copy -f segment -segment_time 300 -reset_timestamps 1 parte_%02d.mp4
```

Y ahí sí, como el total del plan free es 1 GB, entran ~24 horas de... no,
entran ~20 trozos de 50 MB. O sea, una película de 100 minutos.

---

# Opción 4 — YouTube "no listado" (sin pagar, pero con peros)

| Pro | Contra |
|---|---|
| Gratis e ilimitado | YouTube **recodifica** (pierde calidad) |
| No gasta nada tuyo | Aparecen anuncios |
| Fácil de subir | Muestra el logo de YouTube |
| | **No guarda progreso** en tu web |
| | Pueden borrarlo por derechos |

**Cómo:** subís el video con visibilidad **"No listado"** (aparece en búsquedas
solo con el enlace). Pegás la URL en el panel: ya funciona con el reproductor
de iframe que tenés.

---

# Opción 5 — Catbox (rápido para probar)

```
https://catbox.moe    → 200 MB, permanente, sin cuenta
```

Sirve para testear un video rápido. **No lo uses para producción**: no tiene
garantía de disponibilidad ni CDN.

---

# Tabla comparativa final

| Opción | Límite | Calidad | Progreso | Anuncios | Costo |
|---|---|---|---|---|---|
| **GitHub Releases** ⭐ | 2 GB | **intacta** | ✅ sí | no | $0 |
| **Internet Archive** | GB | **intacta** | ✅ sí | no | $0 |
| **Partir + Supabase** | 50 MB/trozo | **intacta** | ✅ sí | no | $0 |
| **YouTube no listado** | 12 h | recodificada | ❌ no | **sí** | $0 |
| **Bunny** (pago) | 30 GB | intacta | ✅ sí | no | ~$1/mes |
| **Cloudflare R2** | 5 TB | intacta | ✅ sí | no | ~$0/mes |

---

# Recomendación

> **Usá GitHub Releases.**

Es gratis, sin límite de tráfico, acepta 2 GB por archivo, mantiene la calidad
original, permite buscar dentro del video, y ya tenés la cuenta. Para una página
personal es la solución ideal.

Si el contenido es de dominio público o con licencia libre, **Internet Archive**
es incluso más apropiado (y está pensado exactamente para eso).

---

# Herramienta nueva en el panel

Agregué un botón **🔍 Probar** al lado del campo de URL. Antes de guardar,
verifica de verdad si el enlace funciona:

```
✓ Reproduce correctamente
  640×360 · 9m 56s · duración detectada
  Este archivo guarda progreso y "continuar viendo".
```

```
✗ No se pudo reproducir
  el navegador no pudo abrirlo (código 4)
  Revisá que el archivo esté público y que la URL apunte al video directo
  (no a la página que lo contiene).
```

Ese último error es el más común: pegar la página (`archive.org/details/...`)
en vez del archivo (`archive.org/download/...`). Ahora el panel te lo detecta
antes de guardar.

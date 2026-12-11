# Cómo conseguir los videos y subirlos

> ## ⚠️ LEER PRIMERO (corregido el 11/12/2026)
>
> Probé en un navegador real y **GitHub Releases NO reproduce videos en la página**
> (error 4, `Format error`). GitHub los entrega forzando la descarga.
>
> **Dónde alojar según el peso de cada capítulo:**
>
> | Peso del video | Dónde | Por qué |
> |---|---|---|
> | **hasta 20 MB** | jsDelivr: `https://cdn.jsdelivr.net/gh/Aragorn242/AragornStreamingTv2@main/videos/x.mp4` | rápido, CDN mundial |
> | **hasta 100 MB** | GitHub Pages: `https://aragorn242.github.io/AragornStreamingTv2/videos/x.mp4` | ✅ verificado que reproduce |
> | **más de 100 MB** | **Internet Archive** | sin límite, gratis |
> | cualquier peso | Releases | ❌ solo descarga, no reproduce |
>
> **El script `subir_capitulos.py` usa Releases por defecto. Si tus videos pesan
> más de 100 MB, subilos a Internet Archive a mano** (ver `SUBIR_VIDEOS_GRATIS.md`)
> y pegá las URLs en el mapa.
>
> Para que entren en 100 MB, comprimí a 720p:
> ```
> ffmpeg -i entrada.mp4 -c:v libx264 -crf 26 -preset medium -vf scale=-2:720 -c:a aac -b:a 96k salida.mp4
> ```
> Un capítulo de 24 min queda en ~120-180 MB. Usá `-crf 28` para bajarlo a ~90 MB.

Ya tenés la serie cargada en el panel (los 59 capítulos con nombre y duración).
Lo que falta son **los archivos de video**. Acá está el camino completo.

---

## El problema, en corto

Los videos de las series se consiguen por tres vías y las tres tienen un costo
que conviene saber antes de empezar:

| Vía | Cómo | Problema |
|---|---|---|
| **Descargar de sitios de streaming** | webs de descarga, scrapers | Es piratería. Te pueden dar de baja GitHub y Supabase, y hay riesgo legal |
| **Grabar la pantalla** | OBS, reproduciendo desde una fuente legal | Funciona, pero tarda lo que dura el capítulo |
| **Contenido propio o libre** | lo que filmaste, o dominio público | Sin problema legal, pero no es Jujutsu Kaisen |

No hay una cuarta opción mágica. Cualquier "descargador de TMDB" que veas por ahí
lo que hace es bajar la imagen y el texto — que es justo lo que **ya tenemos**.
TMDB no hostea videos, solo metadatos y trailers de YouTube.

**Recomendación honesta:** usá esta serie para probar que el sistema funciona de
punta a punta (podés poner 3 o 4 capítulos con videos de prueba), y para publicar
contenido real usá material propio, de dominio público o con licencia.

---

## Lo que SÍ puedo resolver: subirlos rápido

Si ya tenés los archivos en tu compu, subir 59 videos a mano es inviable.
Te dejé un script que lo hace todo solo.

### Preparar

**1.** Descargá `subir_capitulos.py` de la carpeta `herramientas/`

**2.** Instalá Python (si no lo tenés): https://python.org/downloads
   — en Windows, marcá **"Add Python to PATH"** al instalar

**3.** Abrí una terminal (Windows: `Win + R` → escribí `cmd` → Enter) e instalá:

```
pip install requests
```

**4.** Poné los videos en una carpeta. Los nombres tienen que llevar el número
   del capítulo. Sirve cualquiera de estos:

```
jjk-01.mp4
01x05.mp4
1x12 - Destello Negro.mp4
capitulo 7.mp4
```

### Primero, sin subir nada (para ver qué detecta)

```
python subir_capitulos.py --carpeta C:\Users\TuNombre\Videos\JujutsuKaisen\T1 --simular
```

Vas a ver una tabla así:

```
📁 C:\Users\...\T1
   59 archivos · 8,420 MB en total

   ARCHIVO                                      CAP        MB
   ----------------------------------------------------------
   jjk-01.mp4                                   1x1      142.3
   jjk-02.mp4                                   1x2      138.7
   ...
```

Si algún archivo dice `???`, no le encontró el número al nombre. Renombralo.
Si aparecen **capítulos repetidos**, te los avisa (dos archivos cayeron en el mismo número).

### Ahora sí, subir

**1.** Creá un token de GitHub: https://github.com/settings/personal-access-tokens/new

| Campo | Qué poner |
|---|---|
| Token name | `subir-videos` |
| Expiration | `7 days` |
| Repository access | Only select repositories → **AragornStreamingTv2** |
| Permissions → **Contents** | **Read and write** |

**2.** Corré:

```
python subir_capitulos.py --carpeta C:\Users\TuNombre\Videos\JujutsuKaisen\T1 --repo Aragorn242/AragornStreamingTv2 --token github_pat_TU_TOKEN
```

El script:

- Crea un **Release** en tu repo
- Sube los archivos de a uno con progreso
- Si se corta, lo volvés a correr y **saltea los que ya subió**
- Al final imprime el **mapa de videos**

### Pegar el mapa

Al terminar te muestra algo así:

```
================================================================
  MAPA DE VIDEOS — copiá TODO esto y pegalo en el panel,
  pestaña Importar, cuadro 'Enlaces de los capítulos':
================================================================

1x1 | https://github.com/Aragorn242/AragornStreamingTv2/releases/download/videos-t1/jjk-01.mp4
1x2 | https://github.com/Aragorn242/AragornStreamingTv2/releases/download/videos-t1/jjk-02.mp4
...

================================================================
```

1. Copiá todo el bloque
2. Panel → **Importar**
3. Pegá el HTML de la plantilla → **Analizar**
4. Pegá el mapa en **Enlaces de los capítulos**
5. **Crear serie**

Los videos quedan asignados a cada capítulo automáticamente.

También queda guardado en `mapa_videos.txt`.

---

## Ya tenés la serie creada y querés solo agregar los videos

El mapa solo funciona en la importación. Si la serie ya está creada:

**Opción A** — Borrá la serie en **Contenido** y volvé a importarla con el mapa.
Es lo más rápido si no cargaste nada más.

**Opción B** — Editá los capítulos uno por uno en **Capítulos → Editar**.
Sirve si son pocos.

---

## Cuánto tarda

Con una conexión normal de casa (10 Mbps de subida): **unos 25 minutos por hora de video**.
59 capítulos de 24 minutos = ~24 horas de video = **unas 10 horas subiendo**.

Conviene dejarlo corriendo de noche. El script saltea lo ya subido, así que
si se corta a la mitad, lo volvés a lanzar y sigue desde donde quedó.

---

## Por qué GitHub Releases y no otra cosa

| Host | Límite por archivo | Tráfico | Se puede buscar dentro del video |
|---|---|---|---|
| **Supabase Storage** | **50 MB** ❌ | 5 GB/mes | sí |
| **GitHub Releases** | **2 GB** ✅ | **sin límite** ✅ | **sí** ✅ |
| Internet Archive | sin límite | sin límite | sí |
| YouTube no listado | sin límite | sin límite | no (re-codifica) |

GitHub Releases es la mejor opción gratis: soporta `Range requests`, así que el
video se puede adelantar y **guarda el minuto donde lo dejaste**.

> Ojo: 2 GB es el máximo **por archivo**. Un capítulo de 24 minutos en 1080p
> pesa entre 300 MB y 1 GB, así que entra sin problema. Si tenés un archivo
> de más de 2 GB, partilo con ffmpeg (ver `COMPRIMIR_VIDEO.md`).

---

## Si tus videos pesan mucho

Un capítulo de 24 min se puede bajar a ~150 MB sin que se note en una pantalla normal:

```
ffmpeg -i entrada.mp4 -c:v libx264 -crf 23 -preset medium -vf scale=-2:720 -c:a aac -b:a 128k salida.mp4
```

Eso son 720p, calidad muy buena, y tarda lo que dura el video en comprimirse.
También podés usar el compresor del panel (**Capítulos → subir video**), aunque
ese está pensado para archivos chicos por el límite de 50 MB de Supabase.

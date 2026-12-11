# Cómo subir la actualización (5 minutos)

## Situación actual

Tu sitio **ya está publicado** en https://aragorn242.github.io/AragornStreamingTv2/
y tiene la versión principal funcionando. Solo le faltan los archivos que agregamos
después.

| Archivo | En tu web |
|---|---|
| `js/db.js` | ✅ ya está |
| `js/app.js` | ✅ ya está |
| `js/supabase-config.js` | ✅ ya está |
| `css/style.css` | ✅ ya está |
| `assets/banner-home.jpg` | ✅ ya está |
| **`js/embeds.js`** | ❌ **falta** (embeds de YouTube, etc.) |
| **`js/importador.js`** | ❌ **falta** (importar plantillas) |
| **`js/compresor.js`** | ❌ **falta** (comprimir videos) |
| **`js/admin.js`** | ⚠️ hay que reemplazarlo |
| **`admin.html`** | ⚠️ hay que reemplazarlo |

Para subir **solo lo que falta** te preparé el archivo **`ACTUALIZAR_SOLO_ESTO.zip`** (30 KB).

---

# Opción A — Desde la web de GitHub (la más rápida, sin instalar nada)

## Paso 1 — Descargar y descomprimir

Descargá `ACTUALIZAR_SOLO_ESTO.zip` de tu workspace y descomprimilo.
Vas a ver:

```
css/
   style.css
js/
   admin.js
   compresor.js
   embeds.js
   importador.js
admin.html
```

## Paso 2 — Subir los 3 archivos nuevos

1. Entrá a **https://github.com/Aragorn242/AragornStreamingTv2**
2. Fijate en qué carpeta estás: tenés que estar en la **raíz** del repo
   (donde ves `index.html`, `admin.html` y las carpetas `css`, `js`, `assets`)
3. Hacé clic en la carpeta **`js`**
4. Arriba a la derecha: **Add file** → **Upload files**
5. Arrastrá los 3 archivos nuevos:
   - `embeds.js`
   - `importador.js`
   - `compresor.js`
6. Abajo, en el mensaje, escribí: `Agregar embeds, importador y compresor`
7. **Commit changes**

## Paso 3 — Reemplazar los 2 modificados

1. Volvé a la **raíz** del repo (clic en el nombre del repo arriba a la izquierda)
2. **Add file** → **Upload files**
3. Arrastrá:
   - `admin.html`
   - la carpeta `css` **con** `style.css` adentro

   > Si arrastrás la carpeta `css`, GitHub resuelve la ruta `css/style.css` sola.
   > Si no te deja, entrá a la carpeta `css` del repo y subí ahí el `style.css`.
4. Mensaje: `Actualizar admin y estilos`
5. **Commit changes**

## Paso 4 — Reemplazar `js/admin.js`

1. Entrá a la carpeta **`js`**
2. Arriba a la derecha: **Add file** → **Upload files**
3. Arrastrá `admin.js`
4. GitHub va a decir que ya existe y lo va a **reemplazar**
5. **Commit changes**

## Paso 5 — Esperar y verificar

Esperá **1-2 minutos** (GitHub Pages tarda en publicar).

Después abrí estas dos direcciones. Tienen que **cargar código**, no dar 404:

- https://aragorn242.github.io/AragornStreamingTv2/js/embeds.js
- https://aragorn242.github.io/AragornStreamingTv2/js/importador.js

Y abrí el panel con `Ctrl + Shift + R`:

- https://aragorn242.github.io/AragornStreamingTv2/admin.html

Tiene que aparecer la pestaña **Importar**.

---

# Opción B — Con GitHub Desktop (más rápido si ya lo usás)

1. Abrí **GitHub Desktop**
2. Arriba tiene que decir **Current repository: AragornStreamingTv2**
   - Si no: `File → Clone repository → Aragorn242/AragornStreamingTv2`
3. Menú `Repository → Show in Explorer` (abre la carpeta en tu compu)
4. Copiá los archivos del ZIP **encima** de los existentes:
   - `js/embeds.js`, `js/importador.js`, `js/compresor.js` → carpeta `js`
   - `js/admin.js` → reemplaza el que hay
   - `admin.html` → reemplaza el que hay
   - `css/style.css` → reemplaza el que hay
5. Volvé a GitHub Desktop: vas a ver la lista de cambios
6. Abajo a la izquierda, en **Summary**: `Embeds, importador y compresor`
7. **Commit to main** → **Push origin**
8. Esperá 2 minutos y refrescá con `Ctrl + Shift + R`

---

# Opción C — Arrastrar todo de nuevo (si te resulta más simple)

Si te marean los pasos, subí **todo** de nuevo con `AragornStreamingTV-v2.zip`:

1. Descomprimilo
2. Entrá a la raíz del repo en GitHub
3. **Add file → Upload files**
4. Arrastrá **todo el contenido** (las carpetas `css`, `js`, `assets` y los `.html`)
5. Commit

GitHub reemplaza los archivos que ya existen y agrega los nuevos.

> ⚠️ **Importante:** arrastrá el **contenido** de la carpeta, no la carpeta
> contenedora. Si ves una carpeta `AragornStreamingTV-v2` dentro del repo,
> eso es el error clásico: la web queda en 404.

---

# Cómo saber si quedó bien

## Verificación rápida (hacelo vos en el navegador)

Abrí estas 6 direcciones. Tienen que dar contenido:

| URL | Esperado |
|---|---|
| `.../AragornStreamingTv2/` | la página principal |
| `.../js/embeds.js` | código JavaScript |
| `.../js/importador.js` | código JavaScript |
| `.../js/compresor.js` | código JavaScript |
| `.../admin.html` | el login del panel |
| `.../assets/banner-home.jpg` | el banner |

Si alguna da **404**, ese archivo no se subió. Repetí el paso correspondiente.

## Verificación en el panel

1. Abrí `admin.html` e iniciá sesión
2. Tenés que ver **4 pestañas**: Contenido · Capítulos · **Importar** · Página
3. Si ves "Importar", funcionó

---

# Si algo falla

**Sigue apareciendo la versión vieja**
Es caché del navegador. `Ctrl + Shift + R` (Windows) o `Cmd + Shift + R` (Mac),
o probá en una ventana de incógnito.

**La página carga sin estilos**
`css/style.css` no se subió o quedó en otra ruta. Verificá que exista
`.../css/style.css`.

**El panel no tiene la pestaña Importar**
`admin.html` o `js/admin.js` quedaron viejos. Volvé a subirlos.

**Todo da 404**
Se creó una carpeta de más. En el repo tiene que verse `index.html` en la raíz,
no dentro de otra carpeta.

**"No se pudo cargar el importador"**
`js/importador.js` no se subió. Ese es el archivo que falta.

---

# Después de subir

Una vez que el panel tenga la pestaña **Importar**, podés hacer esto:

1. **Importar** → pegá el HTML de la plantilla → **Analizar**
2. Revisá lo detectado → **Crear serie**
3. Completá los videos faltantes en **Capítulos → Editar**
4. Refrescá la página principal con `Ctrl + F5`

Para los videos, acordate de `SUBIR_VIDEOS_GRATIS.md`: GitHub Releases acepta
2 GB por archivo sin límite de tráfico y sin perder calidad.

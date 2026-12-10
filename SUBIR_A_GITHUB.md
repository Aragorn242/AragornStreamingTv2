# Cómo publicar la versión nueva (5 minutos)

## Tu sitio actual

| Dato | Valor |
|---|---|
| Repositorio correcto | **AragornStreamingTv2** |
| URL del sitio | https://aragorn242.github.io/AragornStreamingTv2/ |
| URL del panel | https://aragorn242.github.io/AragornStreamingTv2/admin.html |

> El repo `AragornStreaming` (sin el "Tv2") es otro proyecto y no tiene nada. Ignoralo.

## Qué tiene la versión nueva que no tiene la que está online

- `js/db.js` → **falta en tu web**, sin este archivo la página no lee la base
- `js/app.js` actualizado (buscador, Mi Lista, continuar viendo, perfiles, comentarios)
- `js/admin.js` actualizado (CRUD completo, no solo editar imágenes)
- `index.html` y `admin.html` nuevos
- `css/style.css` nuevo
- `assets/` (logo, hero, video de muestra)
- Sobran `js/user.js` y `js/backend.js` (ya no se usan)

---

## Opción A — Con GitHub Desktop (la más fácil)

**1.** Descargá el ZIP `AragornStreamingTV-v2.zip` y descomprimilo.

**2.** Abrí **GitHub Desktop** → arriba dice **Current repository: AragornStreamingTv2**
   - Si no está seleccionado: `File → Clone repository → Aragorn242/AragornStreamingTv2`
   - Y `Repository → Show in Explorer` para abrir la carpeta en tu compu

**3.** **Borrá todo** lo que haya dentro de esa carpeta
   (menos la carpeta oculta `.git`, si la ves — no la toques)

**4.** Copiá **todo** el contenido del ZIP dentro de esa carpeta

**5.** Volvé a GitHub Desktop. Vas a ver la lista de archivos cambiados.

**6.** Abajo a la izquierda, en el campo **Summary**, escribí:
```
Version 2 con Supabase
```

**7.** Pulsá **Commit to main** → después **Push origin** (arriba a la derecha)

**8.** Esperá 1–2 minutos y abrí el sitio con `Ctrl` + `F5`

---

## Opción B — Directo en la web de GitHub

**1.** Entrá a https://github.com/Aragorn242/AragornStreamingTv2

**2.** Botón **Add file** → **Upload files**

**3.** Arrastrá todos los archivos del ZIP descomprimido
   - ⚠️ Arrastrá las **carpetas** (`css`, `js`, `assets`), no archivos sueltos
   - GitHub reemplaza los que ya existen

**4.** Abajo: **Commit changes**

**5.** Borrá los archivos viejos que ya no se usan:
   - `js/user.js` → abrirlo → ícono del tachito 🗑 → Commit
   - `js/backend.js` → lo mismo (si existe)

---

## Verificar que quedó bien

Abrí estas dos y tienen que dar **200** (que carguen, no 404):

1. https://aragorn242.github.io/AragornStreamingTv2/js/db.js
2. https://aragorn242.github.io/AragornStreamingTv2/js/app.js

Si `db.js` da 404, la subida no tomó: repetí el paso 3.

Después abrí el sitio con `Ctrl` + `F5` (importante, si no ves la versión vieja).

---

## Activar el panel

Una vez que el sitio cargue bien:

1. Andá a https://aragorn242.github.io/AragornStreamingTv2/admin.html
2. Entrá con el correo y contraseña del usuario que creaste en Supabase
3. **Contenido → ＋ Nuevo contenido**

---

## Si algo falla

**La página carga vacía o sin estilos**
Faltó subir `css/style.css`. Verificá que exista la carpeta `css`.

**"El catálogo está vacío" es correcto**
Todavía no cargaste contenido. Es el estado normal antes del primer título.

**El panel dice "Tu cuenta no está habilitada como administradora"**
El UUID no quedó anotado. Abrí el SQL Editor de Supabase y ejecutá:

```sql
select u.email, a.user_id
from public.admin_users a
join auth.users u on u.id = a.user_id;
```

Si no devuelve nada, agregalo con:

```sql
insert into public.admin_users (user_id)
values ('95f2946a-78dc-464e-9986-564a1e5af258');
```

**Sigue apareciendo la versión vieja**
Es caché. `Ctrl` + `Shift` + `R` o probá en una ventana de incógnito.

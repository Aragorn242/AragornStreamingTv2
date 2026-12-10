# AragornStreamingTV — Guía de instalación

Versión 2.0 · Frontend estático + Supabase (Auth, base de datos y Storage).

---

## 1. Qué hay en esta carpeta

```
index.html                 Página pública (la que ve todo el mundo)
admin.html                 Panel de administración (privado, noindex)
css/style.css              Estilos (oscuro/violeta, responsive)
js/supabase-config.js      ← ACÁ pegás tus credenciales
js/db.js                   Capa de datos (Supabase + modo demo)
js/app.js                  Lógica de la página pública
js/admin.js                Lógica del panel
sql/00_todo_en_uno.sql     ← Todo el SQL (tablas, RLS, buckets)
assets/logo.svg            Logo (reemplazalo por el tuyo)
assets/hero.svg            Fondo del hero por defecto
```

---

## 2. Configurar Supabase (15 minutos)

### Paso 1 — Crear el proyecto
1. Entrá a <https://supabase.com> → **New project**.
2. Anotá la contraseña de la base de datos.
3. Esperá ~2 minutos a que se aprovisione.

### Paso 2 — Correr el SQL
1. En Supabase, abrí **SQL Editor** → **New query**.
2. Pegá **todo** el contenido de `sql/00_todo_en_uno.sql`.
3. Pulsá **Run**. Debería terminar con `Success. No rows returned`.

Eso crea: `admin_users`, `site_settings`, `content`, `episodes`, `profiles`,
`watchlist`, `watch_progress`, `comments`, las políticas RLS y los buckets
públicos `images` y `videos`.

### Paso 3 — Crear tu cuenta de administrador
1. **Authentication → Users → Add user → Create new user**.
2. Poné tu correo y una contraseña. Marcá **Auto Confirm User** (si aparece).
3. Copiá el **UUID** del usuario creado.
4. Volvé al **SQL Editor** y ejecutá:

```sql
insert into public.admin_users (user_id)
values ('PEGA-AQUI-EL-UUID')
on conflict do nothing;
```

> Sin este paso podés iniciar sesión, pero **no** vas a poder editar nada.
> Es lo que impide que cualquiera que se registre se vuelva administrador.

### Paso 4 — Pegar las credenciales
1. **Project Settings → API**.
2. Copiá **Project URL** y la clave **anon / public**.
3. Abrí `js/supabase-config.js` y reemplazá:

```js
SUPABASE_URL: 'https://tuproyecto.supabase.co',
SUPABASE_ANON_KEY: 'eyJhbGciOi...',   // la anon public, NO la service_role
```

> ⚠️ La clave `service_role` **nunca** va en el frontend ni en GitHub.

### Paso 5 — (Recomendado) Desactivar registros abiertos
**Authentication → Providers → Email** → desactivá **Enable sign ups**
si solo vos vas a crear cuentas. Así nadie se registra solo.
Si lo dejás activo, igual no pueden administrar: RLS solo deja escribir a
quienes están en `admin_users`.

---

## 3. Publicar en GitHub Pages

1. Copiá **todo** el contenido de esta carpeta dentro de tu repositorio.
2. GitHub Desktop → **Changes** → **Commit to main** → **Push origin**.
3. En el repo: **Settings → Pages** → Branch `main`, Folder `/ (root)` → Save.
4. Esperá 1–2 minutos y abrí `https://TU-USUARIO.github.io/TU-REPO/`.
5. Entrá a `/admin.html`, logueate y cargá contenido. Refrescá con **Ctrl+F5**.

---

## 4. Cómo se usa el panel

| Pestaña | Qué hace |
|---|---|
| **Contenido** | Crear / editar / eliminar series, películas, anime, etc. Subir portada (JPG/PNG/WEBP/GIF ≤ 10 MB) o pegar URL. Marcar como destacado (aparece en el hero). |
| **Capítulos** | Elegís un contenido y administrás sus capítulos: temporada, número, título y video (subida MP4/WebM ≤ 500 MB o URL). |
| **Página** | Nombre del sitio, título y descripción del hero, slogan, imagen principal y logo. |

Consejos:
- **Un capítulo por número** dentro de la misma temporada (restricción de la base).
- Si tenés videos grandes, subilos a YouTube/Vimeo y usá una URL directa `.mp4`,
  o mejor, subí el archivo al bucket `videos`.
- El contenido marcado como **destacado** define qué se muestra en el hero.

---

## 5. Funciones incluidas

**Público**
- Hero dinámico con el contenido destacado (título, sinopsis, año, nº de capítulos).
- Filtros por categoría (Películas, Series, Anime, Videojuegos, Deportes, Infantil, Tendencias).
- Secciones automáticas: Continuar viendo, Mi Lista, Destacados, Tendencias, por categoría.
- **Buscador en vivo** por título, categoría y descripción.
- **Mi Lista** (favoritos) con un clic.
- **Continuar viendo** con barra de progreso real, por capítulo.
- Reproductor con **autoguardado de posición**, reanudar donde lo dejaste y
  **siguiente capítulo automático** a los 4 s.
- Panel de detalle con temporadas, capítulos y **comentarios**.
- **Perfiles** (incluido perfil infantil) con Mi Lista y progreso separados.
- Diseño responsive con barra de navegación inferior en móvil.
- Atajos: `Esc` cierra reproductor/paneles.

**Administración**
- Login real con Supabase Auth + verificación contra `admin_users`.
- CRUD completo de contenido y capítulos.
- Subida de imágenes y videos al Storage.
- Edición de textos y branding del sitio.
- Todas las escrituras protegidas por RLS (no depende del frontend).

**Modo demo**
Si `js/supabase-config.js` queda con los valores de ejemplo, la página funciona
con 14 títulos de prueba, portadas generadas y favoritos/progreso en
`localStorage`. Sirve para ver el diseño antes de configurar Supabase.
El panel, en cambio, avisa que falta configurar.

---

## 6. Problemas frecuentes

**“Falta configurar Supabase” en el panel**
No pegaste la URL y la anon key en `js/supabase-config.js`, o dejaste los
valores de ejemplo.

**“Tu cuenta no está habilitada como administradora”**
Falta el `insert into admin_users` con tu UUID (Paso 3).

**Error al subir video / “new row violates row-level security”**
No corriste el SQL completo: faltan las políticas del bucket. Volvé a ejecutar
`sql/00_todo_en_uno.sql` (es idempotente, no borra datos).

**El video no reproduce**
Tiene que ser MP4 (H.264) o WebM y ser accesible públicamente. Los enlaces de
Google Drive / Mega no funcionan dentro de `<video>`.

**Los cambios no aparecen en la página**
Refrescá con **Ctrl+F5** (GitHub Pages cachea bastante).

**¿Cómo agrego a un segundo administrador?**
Creá el usuario en Authentication, copiá su UUID y ejecutá el mismo `insert`
en `admin_users`.

---

## 7. Aviso legal

No uses este sitio para distribuir películas, series o anime sin autorización.
En Argentina (y en casi todo el mundo) eso infringe derechos de autor y puede
traer consecuencias legales. Usá contenido propio, con licencia libre
(Creative Commons, dominio público) o con permiso expreso del titular.

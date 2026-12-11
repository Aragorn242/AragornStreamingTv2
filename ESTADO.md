# Estado final del proyecto

Última actualización: 10/12/2026

## ✅ Qué está terminado

| Componente | Estado |
|---|---|
| Sitio en Supabase | Conectado a `jouwbldiswtpkbpnpdsl` |
| 8 tablas | Creadas con permisos y RLS |
| Buckets `images` / `videos` | Creados y públicos |
| Tu cuenta admin | Registrada en `admin_users` |
| Banners integrados | Hero + menú lateral + favicon + login del panel |
| Página pública | Probada de punta a punta |
| Panel de admin | Probado: 3 pestañas + formularios |
| Responsive | Probado en 390px, 900px y 1440px |

## 📁 Archivos del proyecto

```
index.html                 Página pública
admin.html                 Panel (noindex)
css/style.css              Estilos completos
js/supabase-config.js      Credenciales (ya puestas)
js/db.js                   Capa de datos
js/app.js                  Lógica pública
js/admin.js                Lógica del panel
assets/banner-home.jpg     Banner horizontal (hero)
assets/banner-home-small.jpg  Banner chico (barra superior)
assets/logo-mark-256.png   Símbolo recortado (menú + favicon)
assets/logo-512.png        Logo cuadrado
assets/logo-icon.png       Ícono 180px
assets/videos/demo.mp4     Video de muestra (CC)
sql-historico/             SQL que ya se ejecutó (no hace falta más)
```

## 🚀 Lo único que falta: subirlo a GitHub

El sitio online (`aragorn242.github.io/AragornStreamingTv2`) todavía tiene la
versión vieja. Para actualizarlo seguí **SUBIR_A_GITHUB.md**.

Verificación rápida después de subir:

| URL | Debe dar |
|---|---|
| `.../AragornStreamingTv2/js/db.js` | 200 |
| `.../AragornStreamingTv2/js/supabase-config.js` | 200 |
| `.../AragornStreamingTv2/assets/banner-home.jpg` | 200 |
| `.../AragornStreamingTv2/js/data.js` | **404** (viejo, debe desaparecer) |
| `.../AragornStreamingTv2/js/user.js` | **404** (viejo, debe desaparecer) |

## 🔐 Pendientes de seguridad (2 minutos)

**1. Cerrar registros públicos**
https://supabase.com/dashboard/project/jouwbldiswtpkbpnpdsl/auth/providers
→ Email → desactivar **Enable sign ups**

Durante las pruebas se creó un usuario sin confirmar:
`prueba.arena.2026@gmail.com`. No tiene permisos de nada, pero conviene
borrarlo en **Authentication → Users**.

**2. Revocar el token de acceso**
https://supabase.com/dashboard/account/tokens
→ borrar el token que empieza con `sbp_`

**3. Cambiar la contraseña de la base** (opcional)
Settings → Database. No afecta el funcionamiento del sitio.

## 📝 Cómo usar el panel

1. Abrí `.../admin.html`
2. Entrá con tu correo y contraseña de Supabase
3. **Contenido → ＋ Nuevo contenido**
   - Título, categoría, año, descripción
   - Subí la portada o pegá una URL
   - Marcá "Destacado" si querés que salga en el hero
4. **Capítulos → elegí el contenido → ＋ Nuevo capítulo**
   - Temporada, número, título
   - Subí MP4/WebM (hasta 500 MB) o pegá una URL
5. Refrescá la página principal con `Ctrl+F5`

## ⚠️ Límite importante de Storage

- El proyecto acepta **50 MB por archivo** (`fileSizeLimit: 52428800`)
- Almacenamiento total del plan gratuito: **1 GB**
- El panel ya avisa esto y ofrece compresión integrada
- Ver `herramientas/LIMITE_50MB.md` para las opciones (Bunny Stream, etc.)

## 💡 Notas

- Las portadas se suben al bucket `images` (máx. 10 MB)
- Los videos al bucket `videos` (máx. 50 MB; comprimí antes)
- El hero muestra el contenido destacado si existe; si no, el banner del sitio
- Los comentarios requieren que el usuario inicie sesión
- Mi Lista y el progreso funcionan sin cuenta (local) y se sincronizan al entrar

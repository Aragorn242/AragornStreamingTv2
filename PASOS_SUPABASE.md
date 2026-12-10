# Conexión con Supabase — estado y pasos

## ✅ Ya configurado

| Dato | Valor |
|---|---|
| Proyecto | **Aragorn242's Project** |
| Referencia | `jouwbldiswtpkbpnpdsl` |
| Project URL | `https://jouwbldiswtpkbpnpdsl.supabase.co` |
| Clave pública | `sb_publishable_N2H_q3o6C1QFrvjuLYNDgw_hQqrhGIw` |

La app ya está conectada: la página y el panel reconocen el proyecto.

## ❌ Falta que hagas 2 cosas en Supabase

Comprobado desde acá: **la base está vacía** (0 tablas) y **no hay buckets de Storage**.
Sin esto, el panel no puede guardar contenido ni subir archivos.

---

### Paso A — Crear las tablas (3 minutos)

1. Abrí <https://supabase.com/dashboard/project/jouwbldiswtpkbpnpdsl/sql/new>
2. Abrí el archivo **`sql/00_todo_en_uno.sql`** de esta carpeta con el Bloc de notas.
3. Seleccioná **todo** (Ctrl+A), copiá (Ctrl+C) y pegalo en el editor de Supabase.
4. Pulsá **Run** (o Ctrl+Enter).
5. Tiene que decir **`Success. No rows returned`**.

Eso crea las 8 tablas, las políticas de seguridad (RLS), la función `is_admin()`
y los buckets públicos `images` y `videos`.

> Si te da un error en rojo, copiame el texto y lo corrijo.
> El archivo se puede volver a correr sin borrar datos.

---

### Paso B — Crear tu usuario administrador (2 minutos)

**B1.** Andá a <https://supabase.com/dashboard/project/jouwbldiswtpkbpnpdsl/auth/users>
→ botón **Add user** → **Create new user**
→ correo tuyo y contraseña (mínimo 6 caracteres)
→ si aparece la opción **Auto Confirm User**, marcala
→ **Create user**

**B2.** En la lista, copiá el **UUID** del usuario (un texto como
`a1b2c3d4-5678-90ab-cdef-1234567890ab`). Podés copiarlo con el botón al lado del ID
o desde el menú `…`.

**B3.** Volvé al SQL Editor y ejecutá, reemplazando el UUID:

```sql
insert into public.admin_users (user_id)
values ('PEGA-AQUI-EL-UUID')
on conflict do nothing;
```

**B4.** Abrí `admin.html` en tu web, entrá con ese correo y contraseña.
Si el login funciona, ya podés crear contenido y subir videos.

---

## Después

1. Cargá tu primer contenido: **Contenido → ＋ Nuevo contenido**.
2. Creá capítulos: **Capítulos → elegí el contenido → ＋ Nuevo capítulo**.
3. Ajustá nombre, slogan y logo en la pestaña **Página**.

## Recomendado (seguridad)

En <https://supabase.com/dashboard/project/jouwbldiswtpkbpnpdsl/auth/providers>
→ **Email** → desactivá **Enable sign ups**.

Así nadie puede registrarse solo. Igual, aunque se registren, no pueden editar
nada: las políticas RLS solo permiten escribir a los usuarios que están en
`admin_users`.

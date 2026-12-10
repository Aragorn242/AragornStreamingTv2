ARAGORNSTREAMINGTV - VERSION CON PANEL ADMIN PRIVADO

PUBLICO
- La pagina principal ya NO muestra el boton Panel Admin.

ADMIN
- Archivo: admin.html
- URL de acceso en GitHub Pages:
  https://TU-USUARIO.github.io/TU-REPOSITORIO/admin.html
- Usuario inicial: aragorn
- Contraseña inicial: AragornAdmin2026!

IMPORTANTE
Esta protección es una barrera del lado del cliente. GitHub Pages es un hosting estatico, por lo que NO puede ofrecer autenticacion realmente segura por sí solo. No guardes datos sensibles ni consideres esta contraseña una seguridad de servidor.

Para seguridad real:
- conectar autenticacion/backend (por ejemplo Supabase/Firebase/otro servidor)
- guardar videos y contenido en almacenamiento remoto
- proteger las operaciones de escritura en el servidor

PUBLICACION
1. Descomprime el ZIP.
2. Copia TODO su contenido dentro del repositorio.
3. En GitHub Pages usa Branch: main y Folder: /(root).
4. Espera la publicacion.
5. Abre /admin.html para entrar al panel.

CAPITULOS PARA TODOS (PC Y CELULAR)
1. Crea un token en GitHub: Settings > Developer settings > Fine-grained tokens,
   solo para este repositorio, permiso "Contents: Read and write".
2. Abre /admin.html, entra, y en "Publicar para todos" escribe usuario/repositorio y pega el token.
3. En la pestaña Capitulos, agrega el capitulo con un link o con un archivo de video.
   - Link: se guarda el link.
   - Archivo (hasta 50 MB): se sube a la carpeta videos/ del repositorio.
4. Al guardar, se publica solo en contenido.json. Los usuarios lo ven en 1-2 minutos.
   Si publicas desde otro dispositivo, los capitulos se combinan sin perder los anteriores.
Para videos mas grandes de 50 MB usa un link a un servicio externo.

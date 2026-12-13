# OHANA SUBLIM — sitio para GitHub Pages

## Publicar
1. En GitHub crea un repositorio **público** llamado `ohana-sublim`.
2. Abre el repositorio, pulsa **Add file → Upload files**.
3. Sube los archivos que están junto a este README: `index.html`, `catalog.js` y la carpeta `assets` (no subas la carpeta `dist`).
4. Pulsa **Commit changes**.
5. Ve a **Settings → Pages**. En **Build and deployment**, elige **Deploy from a branch**, rama `main` y carpeta `/ (root)`, luego **Save**.
6. Espera a que Pages termine y abre el enlace que aparece en esa sección. Normalmente será `https://TU-USUARIO.github.io/ohana-sublim/`.

## Editar después, desde el navegador
1. Abre el repositorio y pulsa la tecla `.` (punto) para abrir github.dev.
2. En `index.html`, edita textos, títulos o enlaces. En `catalog.js` están la conexión del catálogo y su formato. Para cambiar fotos, reemplaza los archivos correspondientes dentro de `assets`, manteniendo sus nombres.
3. Guarda y abre **Source Control** (icono de ramas), escribe un mensaje y pulsa **Commit & Push**. GitHub Pages publica la actualización automáticamente.

También puedes abrir un archivo en GitHub y elegir el lápiz **Edit** para cambios sencillos. github.dev es más cómodo para editar varios archivos.

## Nota
Esta carpeta contiene el sitio compilado listo para publicar. No incluye el proyecto fuente de la IDE. Los cambios de diseño avanzados se hacen en `index.html`; al subir los cambios, Pages vuelve a publicar el sitio. El catálogo consulta productos públicos de Supabase y los pedidos se contactan por WhatsApp.

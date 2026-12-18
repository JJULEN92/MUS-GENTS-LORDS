# V3.3.0 — Reglamento vigente en Rules (v3303)

Parche incremental para V3.3.0, compatible con PREPROD (v3301) y PROD raíz (v3302). No aplicar sobre V3.2.9 sin instalar primero V3.3.0.

**Nombre fijo: `docs/reglamento-mus.pdf`.** El archivo adjunto original se conserva íntegro; se renombra únicamente la copia de la app. Cada año que Julián facilite un nuevo PDF se debe sustituir la copia por el nuevo documento, con exactamente la misma ruta y nombre; no introducir el año en el nombre, no modificar los enlaces ni el código.

1. Extraer el ZIP en `C:\MUS-GENTS-LORDS\PREPROD`, preservando rutas y sustituyendo coincidencias. Commit y push solo de PREPROD. Tras desplegar GitHub Pages, abrir Rules y comprobar que el botón abre el PDF vigente en otra pestaña. También comprobar móvil/PWA.
2. Una vez aprobado, extraer el mismo ZIP en `C:\MUS-GENTS-LORDS` (PROD real, raíz) sin tocar PREPROD u otras versiones. Commit y push solo de archivos raíz. Comprobar Rules en la URL habitual.
3. No se actualizan Apps Script, config.js, manifest ni Sheets. No copiar datos de PREPROD a PROD. La revisión de recursos v3303 renueva la caché de la app; el PDF no se guarda en precache. Tras sustituirlo anualmente, esperar publicación de Pages y refrescar el PDF si la caché HTTP del navegador aún devuelve la anterior.
4. Rollback: revertir el commit de este parche (index, SW, history, tests, documentos nuevos) sin restaurar la base de datos. El backend sigue siendo API 3.3.0; no volver a V3.2.9.

Pruebas locales: 74 PASS / 0 FAIL, incluyendo comprobaciones para enlace, PDF, caché y ambos manifests. La apertura real en navegador debe verificarse tras publicación, no se ha modificado ni publicado ningún entorno desde aquí.

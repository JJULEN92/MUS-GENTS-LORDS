# V3.3.0 — Corrección de ubicación PROD: raíz del repositorio

18/12/2026. La URL habitual real de los jugadores es https://jjulen92.github.io/MUS-GENTS-LORDS/. `v 3.1` es una copia alternativa y no el acceso habitual. PREPROD continúa separado en `PREPROD/`.

El backend original ya fue actualizado y su health real comprobado (ok=true, configured=true, environment=PROD, version=3.3.0). La app en la ruta alternativa carga correctamente clasificación e histórico. No repetir el despliegue de Apps Script ni modificar Google Sheets por la corrección de ruta.

1. Confirma que el repositorio local raíz C:\MUS-GENTS-LORDS contiene index.html, js, assets y PREPROD, y guarda una copia de seguridad de los archivos raíz actuales fuera del repositorio o anota el commit que los conserva. No copiar ni borrar carpetas de versiones o PREPROD.
2. Extrae V3.3.0-PATCH-PROD-RAIZ.zip directamente en C:\MUS-GENTS-LORDS (no en v 3.1, ni en PREPROD). Reemplaza las coincidencias, manteniendo rutas relativas. El config.js es PROD y ya lleva el endpoint original verificado; el backend local es una plantilla con SHEET_ID vacío.
3. Opcional: ejecutar node tests/run-tests.js desde raíz. Referencia local 72 PASS / 0 FAIL. El cambio incluye recursos v3302, SW que no intercepta subcarpetas de otros entornos y arranque histórico de manifest; se mantiene versión API 3.3.0.
4. Revisar GitHub Desktop: solo cambios en archivos de la aplicación de raíz, no en PREPROD ni v 3.1. Commit `V3.3.0 - PROD raiz`. Push origin y esperar despliegue verde de GitHub Pages.
5. Abrir la URL habitual https://jjulen92.github.io/MUS-GENTS-LORDS/ con Ctrl+F5, comprobar que el selector de jugadores carga, la clasificación y los datos históricos permanecen sin cambios. Si hay caché antigua, abrir una vez con ?v=3302, esperar actualización del SW, cerrar/reabrir y comprobar de nuevo la URL raíz sin parámetro, también desde la PWA instalada. No borrar todos los datos de sitio ni cambiar el enlace habitual.
6. Verificar PREPROD sigue independiente. No activar las ligas hasta comprobar la URL habitual. Proceder después con Artista Invitado, calendario real y activación coordinada como acordado, sin mover datos QA de PREPROD.

Rollback: antes de cargar o activar nuevas ligas, si la app raíz no funciona, revertir archivos raíz al commit anterior y restaurar también la versión de backend V3.2.9 en el deployment existente SOLO de acuerdo con Julián. No revertir solo la parte frontend: V329 no puede escribir en API 3.3.0. Si ya hay nuevos resultados/ligas, no hacer rollback directo a V329 sin reconciliar datos y conservar resultados.

Limitación: pruebas locales con mocks, no demuestran el comportamiento del navegador/PWA real. El cambio de scope se ha probado en local para rutas raíz y subcarpetas. Validación real pendiente.

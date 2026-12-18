# V3.3.0 — promoción coordinada a PROD

Candidata aprobada en PREPROD por Julián; aún no desplegada en PROD. Revisión de recursos v3301, API 3.3.0. Este ZIP consolida los dos parches PREPROD sobre V3.2.9. No contiene archivos de datos ni configuración real.

## 1. Antes de cambiar PROD

- Acordar una ventana breve sin uso de la app; cerrar pestañas/PWA y no introducir, editar ni confirmar resultados durante la migración. No abrir la app para verificar hasta que frontend/backend estén coordinados.
- Confirmar carpeta local que sirve la URL PROD, rama/source de GitHub Pages y que el commit de partida corresponde a la baseline V3.2.9. Con GitHub Desktop debe estar limpio. Guardar una copia privada de la carpeta de PROD fuera del repositorio. Registrar commit y versión.
- Crear copia de seguridad privada del Google Sheet original de PROD desde Archivo > Hacer una copia. Anotar temporada activa y partidas pendientes. No borrar la base ni cambiar permisos.
- Antes de extraer el ZIP, copiar privadamente el valor API_URL de js/config.js de PROD. Abrir únicamente ese /exec sin action; comprobar ok=true y version=3.2.9. Si no coincide con lo esperado, detenerse.
- Confirmar en el proyecto Apps Script PROD el ID de Sheet original y que el deployment activo es el endpoint anterior. Guardar respaldo privado del código actual y anotar versión del deployment. No sustituir el deployment por uno nuevo.

## 2. Preparar archivos localmente (todavía sin push)

Extraer el ZIP en la carpeta de PROD (prevista C:\MUS-GENTS-LORDS\v 3.1, verificar previamente), reemplazando archivos y respetando rutas. No extraer en la raíz ni copiar PREPROD completa. En js/config.js mantener APP_ENV=PROD, APP_VERSION=3.3.0 y rellenar API_URL con la URL /exec original de PROD verificada en el paso 1. Dejar el Code.gs del repositorio como plantilla con SHEET_ID vacío. El parámetro se configura únicamente en Apps Script.

Ejecutar node tests/run-tests.js si Node está instalado. Verificar diff: solo ruta de PROD; nada de PREPROD, datos de prueba o secretos. No publicar aún.

## 3. Cambios del Sheet original (sin datos de prueba)

- Añadir E1 type a seasons si falta, sin cambiar encabezados anteriores. Crear seasonplayers con seasonId y playerId si no existe. Se puede copiar selectivamente la cabecera de PREPROD.
- Mantener la clasificatoria original como única activa y no introducir aún la fila guest ni activar ligas nuevas, para permitir una comprobación inicial y rollback sencillo. Si seasons ya tiene las nuevas filas, dejarlas inactivas. Conservar todas las filas históricas y resultados.
- La copia PREPROD no se usa como sustituto del Sheet original: el renombre no cambia el ID y contiene partidas, resultados y otros datos QA. No importar en bloque matches, history, seasonbonus, players o logs.

## 4. Actualizar el backend PROD

En el editor del Apps Script PROD verificado (no PREPROD), sustituir Code.gs por la plantilla del parche. Solo en el editor rellenar SHEET_ID con ID del Sheet PROD original confirmado. Mantener BACKEND_ENV=PROD y BACKEND_VERSION=3.3.0. Guardar. Desde Implementar > Gestionar implementaciones, editar la implementación existente que proporciona el /exec original, elegir nueva versión, mantener permisos existentes, implementar. El /exec debe permanecer idéntico. No ejecutar funciones de escritura manualmente.

Abrir el /exec sin action. Esperado: ok=true, configured=true, environment=PROD, version=3.3.0. Si falla, detenerse, no publicar el frontend; confirmar el Sheet original, no desactivar la huella de protección de PROD. El cliente antiguo no admite el entorno requerido por el nuevo backend; mantener la ventana de mantenimiento hasta completar el siguiente paso.

## 5. Publicar y comprobar en modo común

Revisar de nuevo el diff y config.js; commit sugerido: V3.3.0 - Promocion a PROD. Push origin a la rama de GitHub Pages. Esperar despliegue. Abrir PROD solo tras comprobar que no quedan pendientes que se confirmarían de forma automática sin conocimiento del responsable. Actualizar con Ctrl+F5 y cerrar/reabrir PWA. No borrar todo el almacenamiento del mismo origen.

Validar: sin banda PREPROD, Rank de la clasificatoria y resultados/estadísticas/Hall restantes idénticos a los de referencia, sesión y funcionamiento móvil. No realizar pruebas de escritura ficticias en PROD. La aplicación puede persistir la autoconfirmación de propuestas caducadas reales al cargar; se debe revisar y aceptar previamente este efecto existente.

## 6. Activar la nueva fase, cuando corresponda

- Añadir únicamente la fila de Artista Invitado desde PREPROD si el ID está libre y no existe: name Artista Invitado, role guest, clave vacía. No copiar los demás jugadores ni sustituir flags/descripciones.
- Crear las dos nuevas temporadas o completar las existentes con IDs libres (en la preparación actual, 5 y 6, comprobar que coinciden en PROD). Ambas comparten season=2026-2027; labels distintos y type main / avatar. Mantener ambas NO hasta que el calendario esté listo.
- Copiar de PREPROD solo las asignaciones validadas en seasonplayers si los IDs de temporadas y jugadores coinciden exactamente, sin duplicados. No incluir guest.
- Introducir manualmente calendario real de ambas temporadas en matches; si ya se preparó en PREPROD, copiar solo las filas reales comprobadas, excluyendo cualquier partida QA, resultado de prueba, autoría y logs. No duplicar (seasonId,id). No copiar premios ni bonus de prueba. Introducir exclusivamente los bonus deportivos realmente acordados, si los hay.
- Activar coordinadamente (pegado en bloque de la columna active) NO en la antigua clasificatoria, SI en las dos ligas. Mantener ambas SI hasta finalizar las dos. Verificar 8 y 4 miembros, calendarios y separación de puntuaciones. El premio Gran Pitufo se registra manualmente en history bajo season=2026-2027 cuando lo gane realmente un oficial.

## 7. Rollback

Antes de introducir filas/partidas nuevas o activar fase dual: cerrar aplicación, revertir commit/archivos originales de PROD y restaurar la versión anterior del deployment PROD conservando /exec. Verificar health 3.2.9 y refrescar PWA antes de reabrir. No se necesita restaurar el Sheet completo por haber añadido únicamente cabeceras sin datos.

Después de incorporar guest o activar las dos ligas/registrar nuevas partidas: NO volver sin más a 3.2.9 ni restaurar indiscriminadamente una copia antigua. Congelar actividad, preservar resultados posteriores y acordar hotfix o reconciliación de datos antes de volver a backend/frontend antiguos.

## 8. Estado y cierre

Suite anterior PREPROD: 70 PASS / 0 FAIL, confirmación visual final por Julián. Verificar la ejecución de la suite del ZIP. Las pruebas locales son mocks, no demuestran estado real de PROD. No se ha tocado PROD desde el asistente. Al confirmar la nueva fase y estabilidad, generar baseline completa V3.3.0 aprobada (sin incluir credenciales/datos privados), actualizar documentación de contexto y entregar resumen al HEAD.

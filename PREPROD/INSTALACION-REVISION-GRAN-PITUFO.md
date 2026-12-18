# V3.3.0 — revisión Gran Pitufo (recursos v3301)

Parche incremental para V3.3.0 ya instalada en PREPROD. No aplicar sobre V3.2.9 directamente.

1. Conservar un respaldo de los archivos afectados de PREPROD o el commit anterior.
2. Extraer este ZIP directamente en `C:\MUS-GENTS-LORDS\PREPROD`, sustituyendo coincidencias y manteniendo las rutas. No modificar `js/config.js` ni Apps Script; el ZIP no los contiene.
3. Opcional: ejecutar `node tests/run-tests.js` desde PREPROD. Referencia local 70 PASS / 0 FAIL.
4. Revisar en GitHub Desktop que solo cambia PREPROD. Commit sugerido: `V3.3.0 PREPROD - Icono Gran Pitufo`. Push y esperar GitHub Pages.
5. Actualizar PREPROD (Ctrl+F5 en PC; cerrar y volver a abrir móvil/PWA). Comprobar la cabecera de Gran Pitufo en Hall y la insignia sin texto en el perfil; si hace falta, cargar una vez más tras la actualización del service worker. Validar que el resto de galardones permanece igual.
6. No aplicar a PROD hasta autorización explícita y validación. Para promover esta candidata, aplicar primero el parche V3.3.0 original y después esta revisión (o el diff equivalente), configurar por entorno y seguir GUIA-PREPROD-Y-PROMOCION-V3.3.0.md. No copiar las filas de QA de PREPROD, ni sus bonificaciones, históricos de prueba, partidas ni logs. Mantener el ID de Sheet y endpoint de cada entorno.

Rollback PREPROD: revertir el commit de esta revisión o recuperar index.html, sw.js, js/history.js, js/players.js, tests/run-tests.js, CHANGELOG-V3.3.0.md y RESULTADO-TESTS-V3.3.0.txt de la primera candidata. Eliminar únicamente el icono y este documento nuevos si se desea. No tocar datos.

No se cambia el modelo de datos ni el backend. Se conserva la versión funcional 3.3.0; la revisión de caché es v3301. No se ha comprobado el nuevo aspecto en navegador, solo la suite local; las capturas facilitadas corresponden a la candidata previa.

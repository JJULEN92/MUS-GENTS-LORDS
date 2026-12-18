# V3.3.0 — Reglamento y fechas (recursos v3304)

Parche incremental común para PREPROD (tras V3.3.0 y Gran Pitufo) y PROD raíz (tras V3.3.0-PATCH-PROD-RAIZ). Incluye el anterior parche de reglamento; si ya está instalado, se puede aplicar encima igualmente.

1. Extraer directamente en `C:\MUS-GENTS-LORDS\PREPROD` y sustituir coincidencias, preservando rutas. En GitHub Desktop verificar solo cambios PREPROD, commit y push; esperar Pages.
2. Verificar que Games, tabla/edición y perfil muestran fecha dd/mm/aaaa, que el PDF abre desde Rules y que una partida de prueba en PREPROD conserva su fecha original al guardar. El PDF se denomina siempre `docs/reglamento-mus.pdf`; reemplazar por el nuevo cada año manteniendo nombre.
3. Tras aprobar PREPROD, extraer el mismo ZIP en `C:\MUS-GENTS-LORDS` (raíz PROD), revisar el diff, commit, push y refrescar URL habitual/PWA. No tocar PREPROD, v 3.1, Apps Script ni Sheets de PROD. Config y manifest no están incluidos.
4. Rollback: revertir únicamente el commit de esta revisión; no restaurar datos ni volver a V3.2.9.

Pruebas locales 76 PASS / 0 FAIL, verificadas con mocks. No se ha comprobado el nuevo aspecto en navegador ni modificado ningún entorno real desde aquí.

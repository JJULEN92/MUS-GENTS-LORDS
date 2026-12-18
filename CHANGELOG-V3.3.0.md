# MUS GENTS & LORDS — V3.3.0 (candidata PREPROD)
18/12/2026. Base de trabajo: V3.2.9 aprobada. Aún no se cambia la baseline.

- RF-01/02/03: temporadas duales, miembros explícitos, separación de rankings, colores del Pozo, avisos de configuración. Modo común y corte de ocho conservados.
- RF-04: Artista Invitado, excepción a nombre repetido en las parejas avatar, filtrado de resultados individuales, faltas/avatares, estadísticas/rivales/parejas y acceso/perfil.
- RF-05/06: calendario manual sin cambio de estructura ni reglas; clave compuesta y bonus de temporada; estadísticas y All-Time incluyen oficiales de las dos ligas.
- RF-07: panel de pendientes comunes a las activas, prioridad accionable y navegación/scroll a la tarjeta exacta de Games.
- RF-08: Gran Pitufo desde history en Hall/perfil, sin bonus automático ni premio vacío retroactivo.
- API 3.3.0 con seasonplayers y marcador de entorno. Configuración de entrega deliberadamente vacía, comprobación previa de versión/entorno, protección contra Sheet PROD incorrecto y partición de caché y sesión, recursos v330. Añadido aviso PREPROD y de error de carga visible en login. El POST requiere environment: transición coordinada con el nuevo frontend; no publicar backend y frontend de versiones mezcladas sin ventana de mantenimiento.
- Pruebas: baseline verificada 35 PASS / 0 FAIL. Suite candidata: 68 PASS / 0 FAIL (35 originales, 2 antes no ejecutados, 31 nuevos; mocks, sin datos reales).
- PREPROD pendiente de montar y validar; PROD, baseline y Sheets reales no modificados. Changelog global/contexto se consolidarán cuando se apruebe una nueva baseline estable.

## Revisión final PREPROD, recursos v3301 (18/12/2026)

- Julián confirmó en PREPROD el funcionamiento de modo común, modo doble, resultados y confirmaciones con invitados, navegación a pendientes, bonus, rechazo, autoconfirmación y móvil/PWA. La primera prueba de Hall falló por haber pegado los cuatro campos de history en una sola celda; una vez corregida, las capturas confirman su agrupación y el premio en el perfil.
- Acuerdo: ambas ligas comparten el valor textual season de la edición (p. ej. 2026-2027); conservan IDs, tipos y labels distintos. history.season reúne los premios de ambas ligas sin cambiar la estructura y sin automatizar la concesión del premio.
- Icono Gran Pitufo: PNG facilitado por Julián, sin edición de imagen. Hall de Fame conserva título y ganador; la insignia del perfil/listado solo muestra el icono (repetido por premios de distintas ediciones, como el resto de insignias, hasta 12), con título accesible; sin texto visible.
- Cache y recursos actualizados a v3301, precache del nuevo icono. APP_VERSION y BACKEND_VERSION se mantienen en 3.3.0. No se toca config.js, el backend ni las tablas.
- Suite local: 70 PASS / 0 FAIL, incluyendo nuevas pruebas de edición común/IDs independientes y precache/PNG. Pendiente verificar visualmente el icono tras publicar esta revisión en PREPROD. No se ha modificado ni publicado PROD.

## Candidata autorizada para promoción a PROD (18/12/2026)

- Julián verificó en las capturas la insignia únicamente gráfica en el perfil y el icono correcto en Hall, y autorizó el paso a producción.
- Parche consolidado desde V3.2.9: mismo código validado en PREPROD, configuración plantilla PROD con endpoint y Sheet ID vacíos por seguridad. No se incluyen datos, credenciales ni resultados de QA.
- El Sheet de PROD original es la fuente a conservar. La configuración de temporadas/asignaciones preparada en PREPROD puede trasladarse selectivamente; la copia completa contiene escrituras de QA y no se promueve por renombre sin depuración, reconciliación y acuerdo de identidad de base.
- La baseline estable de V3.3.0 aún depende de verificar el despliegue y los datos reales en PROD.

## Corrección de ubicación real de PROD (18/12/2026)

- Julián confirmó que la URL habitual es https://jjulen92.github.io/MUS-GENTS-LORDS/ y que la carpeta raíz del repositorio es PROD; `v 3.1` era una ruta alternativa. HEAD ya informado por Julián.
- Health real de PROD comprobado: ok=true, configured=true, environment=PROD, version=3.3.0, mismo /exec original y mismo Sheet original. La app nueva en la carpeta alternativa cargó datos y clasificación anterior correctamente. La utilidad de la URL raíz seguía bloqueada por el frontend 329 antiguo.
- Parche consolidado para raíz del repositorio. Config frontend incluye el /exec PROD ya comprobado. No requiere nuevo despliegue de Apps Script ni cambios en el Excel por esta corrección. La plantilla local de Code.gs mantiene Sheet ID vacío.
- Ajuste del SW: rutas propias de cada entorno; si PROD es raíz, no intercepta PREPROD ni otras subcarpetas de versiones. Caché por scope, recursos v3302. Se conserva la ruta de arranque del manifest de la baseline (`./?v=300`) para favorecer continuidad de PWA; verificar en los dispositivos que ya usaban la app.
- No se cambia ninguna regla deportiva. Pendiente comprobar la URL raíz desplegada, la PWA existente y activar ambas ligas con el calendario real.

## Reglamento vigente (18/12/2026, recursos v3303)

- Rules incorpora enlace relativo al PDF oficial facilitado por Julián, guardado sin modificar su contenido como `docs/reglamento-mus.pdf`. Nombre permanente: los próximos PDF de reglamento se copiarán/renombrarán exactamente a esa ruta, sin cambiar el enlace ni el código.
- Las tarjetas de Rules se mantienen como resumen previo (2025-2026), rotulado explícitamente; el PDF es el reglamento vigente. No se modifican reglas de juego ni lógica de puntuación.
- El PDF no se incluye en el precache ni se intercepta por el service worker; se descarga con la caché HTTP normal de GitHub Pages. No se promete disponibilidad offline.
- Parche incremental común para PREPROD (sobre recursos v3301) y PROD raíz (sobre v3302). No incluye config.js, backend, manifest ni datos. Se mantiene la versión API 3.3.0.
- Pendiente comprobar enlace y apertura del PDF en ambos entornos.

## Fechas de las partidas (19/12/2026, recursos v3304)

- Fecha de calendario en formato dd/mm/aaaa en Games, tabla de partidas, formulario de resultado y últimas partidas de los perfiles. Las cadenas ISO (p. ej. 2027-01-22T08:00:00.000Z) muestran solo el día/mes/año de la cadena, sin convertir la zona horaria ni mutar los registros. Las fechas legacy en texto permanecen iguales.
- En el formulario de resultado la fecha ya estaba bloqueada. El guardado omite la columna fecha (el backend actual preserva las columnas no enviadas) para no convertir ni sobrescribir el valor original de Sheets. Sigue exigiéndose una fecha existente.
- Parche consolidado con el reglamento vigente, compatible con PREPROD y PROD raíz tras V3.3.0: no modifica config.js, backend, manifest ni Sheets. Pendiente comprobar la presentación en navegador.

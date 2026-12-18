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

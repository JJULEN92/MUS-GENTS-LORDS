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

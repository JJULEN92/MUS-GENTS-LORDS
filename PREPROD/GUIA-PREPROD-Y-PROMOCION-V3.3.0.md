# MUS GENTS & LORDS — V3.3.0
## Guía de instalación, configuración, validación y promoción
Fecha: 18/12/2026 · Candidata PREPROD sobre V3.2.9. NO publicada en PROD.

Esta entrega es un parche ZIP: incluye exclusivamente archivos nuevos o modificados, con rutas relativas. No es una baseline completa. Usar la baseline aprobada V3.2.9 y no una copia de V2 o de otro sprint. No se han comprobado todavía el despliegue o las cabeceras reales ni se ha creado PREPROD.

## 0. Entornos y garantías

| Elemento | PREPROD | PROD |
|---|---|---|
| Carpeta local | C:\MUS-GENTS-LORDS\PREPROD | C:\MUS-GENTS-LORDS\v 3.1 (ruta prevista según URL; verificar en el repo) |
| GitHub Pages | https://jjulen92.github.io/MUS-GENTS-LORDS/PREPROD/index.html | https://jjulen92.github.io/MUS-GENTS-LORDS/v%203.1/index.html |
| Google Sheets | Nuevo, datos ficticios | Base original, conservada |
| Apps Script | Nuevo proyecto desplegado contra Sheet nuevo | Proyecto actual; cambiar solo tras aprobación |
| js/config.js | APP_ENV = PREPROD y endpoint de pruebas | APP_ENV = PROD y endpoint de producción |
| Code.gs en Apps Script | BACKEND_ENV = PREPROD + ID del Sheet de pruebas | BACKEND_ENV = PROD + ID de la base original verificada |
| Sesión | Claves mus_preprod_* | Claves mus_* originales |
| Caché/SW | Exclusiva de ruta PREPROD | Exclusiva de ruta PROD en 3.3.0 |

El ZIP se entrega con API_URL vacío y SHEET_ID vacío: **no se conecta por defecto**. El backend reconoce la huella de la base PROD aprobada (no requiere guardar su ID en el parche); PREPROD la rechaza y PROD exige que coincida. El frontend verifica por GET sin acción versión, entorno y configuración antes de acceder a datos. Las solicitudes POST incluyen environment, y el backend rechaza valores incompatibles/ausentes. No es un sistema nuevo de autenticación: la deuda de autorización servidor de V3.2.9 continúa fuera del alcance. La comprobación de entorno no verifica por sí sola el contenido o los permisos del Sheet.

**No abrir el frontend con la configuración de V3.2.9 copiada antes de superponer el parche**: cargar la app puede persistir autoconfirmaciones en el backend configurado. No copiar datos reales o contraseñas a PREPROD. El usuario debe aprobar cualquier publicación real, incluido el acceso del nuevo Web App.

## 1. Crear el Google Sheet PREPROD (primer paso)

1. Crear en Drive una hoja de cálculo nueva con nombre sugerido «MUS GENTS & LORDS — PREPROD».
2. Consultar las cabeceras de la hoja de PROD sin alterarla. Copiar solamente la fila 1 de cada hoja indicada (pegado solo valores en el documento NUEVO). No hacer copia íntegra con contraseñas o datos personales.
3. En PREPROD crear las siguientes pestañas con los nombres exactos en minúsculas. Cada una debe tener su cabecera en fila 1, no filas vacías por encima.

| Pestaña | Cabeceras mínimas relevantes al código (conservar todas las reales) | Acción PREPROD |
|---|---|---|
| players | id, name, role, password, avatar, penal, demás campos reales | Copiar cabecera; datos ficticios |
| seasons | seasonId, season o label (según cabecera actual), active | Copiar cabecera y añadir type |
| matches | id, seasonId, fecha, round, teamA_player1, teamA_player2, teamB_player1, teamB_player2, vaca1, vaca2, vaca3, status, winner y demás campos reales | Copiar cabecera exacta; calendario de prueba |
| seasonbonus | seasonId, player, points, reason | Copiar cabecera |
| history | season, category, winners, notes | Copiar cabecera |
| venues | Cabecera real | Copiar cabecera |
| logs | Cabecera real | Copiar cabecera |
| seasonplayers (NUEVA) | seasonId, playerId | Crear dos columnas exactamente |

El código lee con trim, pero hay escrituras que dependen de la cabecera exacta. En matches deben existir con esa grafía id y seasonId; comprobar las cabeceras y aliases utilizados realmente antes de rellenar datos. No inventar columnas ni cambiar cabeceras reales de PROD.

**Punto de control 1:** Julián comunica únicamente las cabeceras reales (fila 1, sin valores de otras filas) de players, seasons, matches, seasonbonus, history, venues y logs, e indica si alguna falta. Se propondrán filas sintéticas precisas para pegar según ese orden real. No hace falta enviar contraseñas ni IDs personales.

### Configuración deportiva después de verificar cabeceras

Los siguientes IDs y nombres son ejemplos de PREPROD, NO valores de PROD.

- Crear 12 jugadores ficticios, ID único por jugador, p. ej. 1–12, nombres Ficticio 01–Ficticio 12; uno admin y resto player. Introducir claves de prueba directamente en el Sheet sin compartirlas. No copiar claves reales.
- Añadir una fila: ID único libre (p. ej. 13), name = Artista Invitado, role = guest, password en blanco, sin bonus, sin flags. No asignarlo en seasonplayers. Si se desea un icono genérico, puede dejarse avatar vacío (se usa el logo).
- Para probar fase común, crear temporada actual ficticia seasonId 4, active SI, type vacío, sin filas seasonplayers para ella. Ocho primeros arriba; 9–12 abajo. Introducir dos o más partidas entre oficiales.
- Para probar fase dual, añadir seasons de prueba seasonId 5 (label Liga principal, type main) y seasonId 6 (label Liga de avatares, type avatar). Desactivar la común y activar las dos nuevas coordinadamente. Usar siempre IDs no legacy para reglas actuales.
- seasonplayers: una fila por oficial. Por ejemplo seasonId 5 con los playerId 1–8 y seasonId 6 con los playerId 9–12; sin duplicados. Escribir ID del jugador, no su nombre. Ningún oficial en ambas activas.
- matches sigue igual. Usar seasonId 5 o 6 según liga; emplear exactamente los nombres de players en las cuatro plazas de pareja. Ejemplo conceptual: en 6, Ficticio 09 + Artista Invitado contra Ficticio 10 + Artista Invitado. También cuatro oficiales de la misma liga avatar pueden jugar juntos. Una misma ID de partida puede repetirse en las dos temporadas, pero no dentro de una.
- No fijar 7 partidas ni crear calendarios automáticos. Dejar vacas/winner y autoría en blanco en partidas aún por jugar; status pending. Al introducir resultados en la app se completa autor/fecha. Preparar una prueba de rechazo y otra de AUTO-24H solo con datos ficticios. El formato legacy nunca cambia.
- seasonbonus: añadir bonos a participantes de ambas temporadas con el seasonId correcto; no duplicarlos en players. El premio Gran Pitufo no genera puntos.
- history: al simular el final, añadir una fila con season = etiqueta correspondiente del campeonato en el histórico, category = Gran Pitufo y winners = nombre oficial del ganador. Solo un ganador; el perfil contará la inscripción por temporada. No hace falta flaggp.
- Mantener ambas ligas activas hasta terminar ambas. Para volver a fase común de prueba, desactivar ambas y activar la temporada común; una activa siempre se interpreta como fase común según acuerdo.

## 2. Preparar frontend local (sin publicar)

1. Confirmar que C:\MUS-GENTS-LORDS corresponde al repositorio de GitHub Desktop mantenido por Julián y que la carpeta de PROD es la que sirve la URL actual. Confirmar la rama/source real en GitHub Pages. No modificarla de momento.
2. Crear C:\MUS-GENTS-LORDS\PREPROD si no existe.
3. Extraer el contenido de V3.2.9-BASELINE.zip directamente DESDE la raíz del ZIP dentro de PREPROD. Deben verse PREPROD\index.html, PREPROD\js, PREPROD\backend, PREPROD\tests, PREPROD\assets, etc. No abrir el index de la baseline.
4. Extraer el ZIP del parche V3.3.0 directamente sobre PREPROD, sustituyendo los archivos coincidentes y conservando rutas relativas. Verificar que no queda una segunda carpeta anidada con el ZIP.
5. Con un terminal en PREPROD, ejecutar node tests/run-tests.js (si Node.js está instalado). La referencia de entrega es 68 PASS / 0 FAIL. Este comando no accede a Google Sheets. No abrir previews.
6. Comprobar que js/config.js sigue con APP_ENV PREPROD y API_URL vacío; Code.gs local con BACKEND_ENV PREPROD y SHEET_ID vacío. Conservar el backend local como plantilla sin configuración real.

## 3. Crear Apps Script PREPROD y enlazarlo exclusivamente al Sheet nuevo

1. Desde el documento NUEVO de PREPROD, Extensiones > Apps Script. Confirmar la identidad del documento antes de continuar. Crear un proyecto separado, con nombre sugerido «MUS GENTS & LORDS — PREPROD 3.3.0». No abrir ni editar el proyecto PROD.
2. Copiar el contenido de PREPROD\backend\Code.gs al fichero Code.gs del editor de este NUEVO proyecto. Solo en editor de Apps Script, configurar SHEET_ID con la cadena de la URL del Sheet PREPROD entre /d/ y /edit. Mantener BACKEND_ENV PREPROD y BACKEND_VERSION 3.3.0.
3. Confirmar que el ID no coincide con el de PROD y que el proyecto está asociado al Sheet nuevo. No pulsar Ejecutar sobre funciones de escritura. Guardar.
4. En Apps Script, Implementar > Nueva implementación > Aplicación web. Ejecutar como propietario del Sheet de pruebas; revisar el acceso requerido para que el frontend estático pueda utilizarlo. Si el usuario autoriza acceso «Cualquier persona», solo con datos ficticios y sin contraseñas reales. No cambiar permisos del Sheet ni de PROD. Si la cuenta restringe esta opción, detenerse y revisar juntos.
5. Copiar la URL de Aplicación web que termina en /exec (no /dev, no el enlace del editor).
6. Abrir únicamente dicha URL /exec sin acción para comprobar salud. Resultado esperado: ok=true, configured=true, environment=PREPROD, version=3.3.0. Si falla, no entrar en la app. Esta lectura no carga partidas ni jugadores.
7. En PREPROD\js\config.js, rellenar API_URL con ese /exec. Dejar APP_ENV PREPROD y APP_VERSION 3.3.0. No usar ninguna de las URLs históricas ni la de PROD. No guardar claves privadas ni el ID de Sheet configurado en el repositorio.

**Punto de control 2:** Julián informa de que el endpoint devuelve los cuatro campos esperados y confirma que el Sheet vinculado es PREPROD. Antes de publicar el frontend de prueba se verifica el diff GitHub y la configuración distinta de PROD. No abrir la app antes de este punto.

## 4. Publicación de prueba y QA

1. En GitHub Desktop verificar cambios. Solo deben afectar a PREPROD/ (puede incluir el frontend completo porque se está creando la carpeta desde cero). No deben aparecer modificaciones ni borrados bajo la ruta de PROD. No publicar archivos con credenciales, backups de Sheets o configuración interna de Apps Script; backend local es plantilla.
2. Con autorización, hacer commit a la rama que sirve GitHub Pages, usando mensaje de versión, y push. Esperar confirmación del deploy de Pages.
3. Visitar la URL PREPROD confirmada. La pantalla de login y el banner indicarán PREPROD. Si falta, detenerse y comprobar caché/URL. La app solo debe listar jugadores ficticios.
4. Comprobar el modo común y después el modo dual de acuerdo con punto 1. Realizar las pruebas en desktop/móvil/iPhone: puntuación/desempate, bonus, IDs compartidos, edición, confirmación/rechazo, autoconfirmación (propuesta de prueba envejecida >24h y recarga), aviso Ver pendientes, rankings, estadísticas, parejas y perfil, Hall de Gran Pitufo, login y coexistencia de PWA.
5. Verificar directamente en el Sheet PREPROD las filas que se actualizaron. No comprobar escribiendo una partida en PROD. Para PWA comprobar que no se reutiliza el login PROD y que el frontend pide scripts v330 desde PREPROD. El SW V3.2.9 puede borrar otras cachés del mismo origen cuando se activa, algo que no controlamos desde PREPROD; verificar coexistencia. No borrar globalmente almacenamiento del origen.
6. Registrar resultados y fallos reales. 68 pruebas locales no equivalen a aprobación PREPROD; la validación real de Apps Script, Sheets, navegación en navegador y PWA aún está pendiente.

**Punto de control 3:** Julián valida PREPROD y el HEAD autoriza el paso a PROD por separado. Hasta entonces no ejecutar el punto 5.

## 5. Promoción de PREPROD a PROD (solo con autorización expresa posterior)

La promoción NO es un volcado de la base PREPROD. Es aplicar los mismos cambios de código ya validados y la configuración de estructura equivalente en la base original.

1. Congelar temporalmente el uso de la app (avisar a los jugadores para cerrar la web/PWA y no introducir ni confirmar resultados durante el cambio). Confirmar PROD real: carpeta/rama, versión del frontend y endpoint/despliegue original mediante GET sin acción, y el ID del Sheet vinculado. Hacer copia de seguridad consistente del Sheet original y del repositorio/frontend/backend/deployment anterior; conservar privada. Registrar qué temporada estaba activa y si quedan resultados pendientes, incluyendo los que podrían auto-confirmarse tras la primera carga. No actualizar si el PROD real no coincide con la versión esperada sin conciliar.
2. Localizar la carpeta PROD exacta. Preparar cambios de código a partir del parche aprobado, o del diff validado en PREPROD si hubo correcciones posteriores. Copiar únicamente archivos modificados con rutas relativas; NO copiar toda la carpeta PREPROD sobre PROD ni su config.js configurado. En js/config.js de PROD establecer APP_ENV = "PROD", APP_VERSION = "3.3.0" y API_URL = URL /exec de PROD real. Mantener endpoint original si se actualiza ese deployment.
3. En el editor del Apps Script PROD (no el PREPROD), pegar backend/Code.gs validado, editar únicamente la configuración: BACKEND_ENV = "PROD", SHEET_ID = ID del Sheet PROD real verificado, BACKEND_VERSION 3.3.0. La huella del Sheet debe coincidir; en caso contrario detenerse y revisar el ID, no eliminar la protección. Guardar. Desde Implementar > Gestionar implementaciones, editar el deployment PROD confirmado y seleccionar una nueva versión de Apps Script. Conservar la versión previa recuperable. Verificar GET /exec sin acción: entorno PROD, versión 3.3.0 y configured=true. El nuevo backend rechaza llamadas POST de clientes antiguos sin environment; el frontend 330 rechaza un backend antiguo. Hay que hacer esta transición coordinada en una ventana de mantenimiento.
4. Sobre el Sheet PROD y solo tras backup/permiso: añadir type a seasons; crear seasonplayers con seasonId, playerId; crear la única fila Artista Invitado en players. Conservar todas las filas existentes y no sobrescribir resultados. Asignar IDs nuevos que no existan, tipos de liga y cada jugador oficial según la clasificación final acordada. Introducir calendario real en matches y bonus reales aprobados correspondientes a su seasonId. Si se quiere verificar primero el formato común, mantener la temporada actual activa hasta autorizar el cambio de fase; no activar media pareja de ligas. Activar principal y avatar y desactivar la clasificatoria anterior de forma coordinada cuando corresponda. No introducir el premio hasta ganar realmente la liga.
5. Verificar diff del frontend (rutas PROD correctas, JS 330, config PROD, no datos de prueba), commit/push aprobado a la rama de Pages. Esperar deploy. Abrir la app solo tras confirmar backend e IDs y conocer posibles autoconfirmaciones. Verificar con operaciones de lectura y resultados existentes; no escribir pruebas ficticias en PROD. Pedir a los jugadores actualizar/reabrir PWA para obtener JS v330; no seguir utilizando frontend 329.
6. Confirmar que Rank, Games, Stats y Hall reflejan los datos reales y ambas ligas; comprobar versión y sesiones. Tras aprobación de Julián/HEAD, conservar una nueva baseline completa V3.3.0 y actualizar CHANGELOG/contexto/roadmap. No declarar estable antes de validar.

## 6. Rollback

PREPROD: conservar la base de prueba y revertir solo la carpeta PREPROD/ al commit anterior o eliminar su publicación con autorización. No tocar PROD. Si hay pruebas escritas, conservarlas como evidencias.

PROD antes del cambio de datos: volver al commit/archivos originales de frontend 329 (incluyendo config, manifest y SW) y restaurar el deployment/version anterior del Apps Script desde su gestor con la autorización correspondiente. Verificar la versión por GET, actualizar la PWA de esa ruta y revisar la configuración activa antes de volver a abrir. Conservar backup.

PROD después de activar las dos ligas o crear filas/partidas nuevas: **no hay rollback automático seguro a V3.2.9** porque esa versión admite solo una temporada y trata al invitado como un jugador ordinario. La retirada de código sin reconciliar datos puede mezclar rankings o contaminar el histórico. No borrar nuevas partidas ni restaurar indiscriminadamente una copia antigua. Parar el uso de la app, preservar cada resultado posterior, hacer backup adicional, avisar al HEAD y acordar un hotfix hacia adelante (preferido si ya existen resultados) o una reversión controlada compatible, solo con autorización. Si aún no hay partidas ni referencias al invitado, se puede plantear el retorno coordinado de configuración y fila nueva, archivando la información antes y sin afectar datos anteriores, siempre con aprobación. Ninguna de estas acciones se realizó.

## 7. Estado de validación y limitaciones

- Código desarrollado sobre el ZIP V3.2.9, sin refactor ni cambios a los esquemas no aprobados. Pruebas reales locales: 68 PASS / 0 FAIL. Incluyen 35 casos originales, T31/T32 hasta ahora inactivos y 31 casos nuevos. Resultado adjunto en el parche.
- El backend de prueba de las pruebas automáticas es simulado, y el DOM de pruebas también; no certifican el navegador real, API, permisos o PWA instalada. Sin previsualizaciones.
- No hay cambios publicados ni lecturas/escrituras reales de Sheet o Apps Script; no se ha verificado el despliegue existente. No están creados PREPROD ni su nuevo endpoint.
- Se preserva el comportamiento histórico de los cálculos, las reglas de puntuación y los permisos de participantes. Las verificaciones de configuración activa y de roster evitan que una configuración inválida contamine las dos ligas. Se usa el último rojo en el Pozo, con prioridad sobre el azul si en un futuro la liga tuviera dos jugadores o menos.
- El campo role=guest impide login/restore y perfil en la aplicación, y la acción savePlayer rechaza su ficha. Esto **no corrige** la falta de autenticación/autorización general del backend anterior ni garantiza protección frente a llamadas directas; no hay una refactorización de seguridad. Las cuestiones de concurrencia y timestamps de AUTO-24H siguen en el backlog.

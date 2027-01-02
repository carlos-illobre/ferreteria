# ADR-0048 — Copias de seguridad de la base, fuera del servidor, en Google Drive

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-20
- **Requerimientos relacionados:** RF-CF-03, RF-CF-04, RF-CF-05 a RF-CF-15, RF-CF-17, RF-CF-18, RF-CF-20, RF-CF-30, RF-CF-31, RF-CF-32, RF-CF-33, RF-CF-34, CU-20,
  RF-US-13, RF-US-29, RF-US-30, [permisos.md](../requerimientos/permisos.md); RNF-01, RNF-16, RNF-18, RNF-24,
  RNF-25, RNF-27, RNF-28; ADR-0021, ADR-0024, ADR-0026, ADR-0031, ADR-0032, ADR-0037, ADR-0043, ADR-0047, ADR-0049;
  ADR-0050 (auditoría)

## Contexto
- Hoy todo vive en el disco de la VPS (RNF-01): si se pierden la máquina, su disco o la cuenta de Oracle, se
  pierden los datos. Las copias de `switch.sh` (ADR-0032 §5) nunca salen de la máquina y no son respaldos.
- **Qué se copia (decisión del responsable): siempre la base y, si se elige, los archivos (§17).** Lo que no se puede recuperar son los datos propios de
  el negocio: ventas, caja, cuentas corrientes, pedidos, recepciones, stock, costos, precios, clientes, usuarios,
  roles y demás datos operativos. Las fotos (productos, logos, documentos), las planillas y las capturas de
  Sugerencias quedan afuera al principio: se vuelven a sacar o se vuelven a pedir a los proveedores.
- **Sin cifrado** (decisión del responsable: las cuentas están protegidas con la verificación en dos pasos). Fuera de eso, la copia sigue las prácticas de una empresa
  grande que depende de su software para operar y tiene obligaciones legales; cada una tiene su decisión en §11.
- El destino es el Google Drive del responsable, configurado desde Administración. **Condición:** la cuenta tiene que
  tener
    la verificación en dos pasos activada y lugar libre (abajo, cuánto). El mismo Drive puede servir a otras
  aplicaciones, cada
    una con pruebas y producción: nada se mezcla entre aplicaciones ni ambientes. Hoy solo Google Drive; más adelante,
  quizás otros proveedores.
- Todo número del negocio que afecta a la aplicación, también horarios y frecuencias, se configura en Administración
  dentro de límites fijos en el código (RF-CF-03, ADR-0049); los de seguridad no se editan desde Administración
  (RF-CF-17). Los secretos de servicios (como el token de Drive) van en `data/secrets/`,
  fuera de la base (ADR-0049).
- Reglas que rigen: temporizadores solo justificados (RNF-28); mantenimiento fuera de la ventana de servicio
  (RNF-16); `OWNER_EMAIL` es el ancla, solo por SSH, nunca en pantalla (ADR-0047 §9); un cliente OAuth de Google
  por ambiente, publicado y hecho a mano (ADR-0031 §1, RNF-18); la aplicación no manda avisos fuera de ella: lo que
  falló o no debió pasar es una **anomalía** (Anomalías, el reporte automático de incidentes, errores y ataques,
  filtrado por permiso según el tipo: «Anomalías por permiso» ([ADR-0052](0052-anomalias-por-permiso.md))), y lo informativo, **«Avisos por permiso»** (definidos con el
  aviso del ancla, ADR-0047 §9).

### Cuánto ocupa y cuánto tarda (estimación; subir y bajar, medidos con la sonda de §13)
| Qué | Valor | De dónde sale |
|---|---|---|
| Base, primer año | 50–150 MB | Crece ≤ 10 MB por mes (`db.growthPerMonth`, RNF-27), más el catálogo de hasta 50.000 productos |
| Diagramas de Procesos, con sus versiones | hasta 25 MB (`diagramsTotalBytes`); unos 19 MB con un uso normal (30 diagramas de 30 KB y sus 20 versiones) | Van en cada copia (ADR-0051 §8); comprimidos, menos de la mitad. Llenar el lugar a propósito suma unos 16 MB comprimidos a cada copia (S6 DEP-5) |
| Base, a los 10 años | ~1,2–1,4 GB | Mismo supuesto |
| Copia comprimida (gzip; SQLite comprime 3 a 5 veces) | 15–40 MB el primer año; ~300 MB a los 10 | — |
| Armarla (`VACUUM INTO` + gzip en la VPS ARM) | segundos (menos de 10 s el primer año) | — |
| Subirla | 2–5 s el primer año | La sonda (§13): 40 MB en 4,7 s (8,5 MB/s) desde la VPS |
| Copias guardadas con los valores iniciales (§7) | ~45 | 8 frecuentes, 7 diarias, 4 semanales, 12 mensuales, 10 anuales, 3 manuales |
| Espacio en Drive | ~0,7–1,8 GB el primer año; crece con la base | — |
| Bajarla y comprobarla (prueba de restauración) | menos de 1 minuto el primer año | La sonda (§13): 40 MB bajan en 2,4 s |

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Destino | Otro disco en la misma VPS | Sin servicios nuevos; rápido | Se pierde con la máquina o la cuenta de Oracle: no cumple RNF-01; tampoco se guardan copias locales (decisión del responsable, §5) |
| | Otra VPS | Control total | Otra máquina que mantener, asegurar y pagar |
| | Almacenamiento de objetos S3 compatible (Backblaze B2, Cloudflare R2) | API estándar; **bloqueo de objetos** (nadie borra una copia antes de tiempo) | Cuenta, tarjeta y costo nuevos; candidato para un segundo destino (§11, «Se revisa si») |
| | Google Drive con alcance completo `drive` | La aplicación arma sola el árbol | Alcance restringido: verificación anual con auditoría; un token robado lee y borra **todo** el Drive |
| | **Google Drive con `drive.file`** | No sensible; cada aplicación ve solo lo que creó; espacio ya pago | El árbol compartido lo arma el responsable a mano; un token robado borra las copias de su ambiente (§11) |
| Qué entra | **Solo la base** | Copias chicas (decenas de MB): se pueden hacer varias por día y guardar 10 años; restaurar es un archivo | Al restaurar faltan las fotos, las planillas y las capturas (§4) |
| | La base y todos los archivos | Restauración completa | 200–650 MB por copia, casi todo fotos de productos que se pueden volver a sacar |
| Cómo se toma la base | **`VACUUM INTO`** (copia consistente sin parar, ya usada por `switch.sh` y `data-copy.sh`) | Compacta; una sola sentencia | Lee la base entera (segundos) |
| | API de copia en línea de SQLite (`db.backup()` de better-sqlite3) | Por partes, sin frenar escrituras | Otra forma de hacer lo mismo; la base es chica |
| | Copiar el archivo | Lo más simple | Con WAL puede quedar inconsistente: nunca |
| Cómo llega la aplicación a su carpeta | **La crea la aplicación y el responsable la mueve una vez** | Comportamiento documentado de `drive.file`; sin scripts de Google en el navegador | Un paso a mano |
| | Google Picker | Sin mover nada | No documentado que una carpeta elegida deje crear archivos adentro; scripts de Google y CSP más abierta |
| Cuándo se copia | **En el horario del local, cada N horas, más una al cierre; se saltea si no hubo cambios** | Los datos solo cambian con el local abierto; la del cierre tiene el día entero | Copias mientras se vende (segundos; §6) |
| | Una vez por día, de madrugada | Fuera del horario | A la madrugada no cambió nada; pierde hasta un día entero |
| Cómo se sabe si hubo cambios | **El SHA-256 de la toma nueva (`VACUUM INTO`, sin comprimir) contra el de la última copia buena** | Sin tablas ni código nuevo en el resto de la aplicación; nunca da «sin cambios» si hubo uno; con las técnicas vaciadas (§4), solo cuentan los datos del negocio | Una toma y una compactación cada N horas (segundos); una lista de tablas que mantener |
| | Contador que suben disparadores (`TRIGGER`) en cada tabla del negocio | Ignora las tablas técnicas | La auditoría (ADR-0050) descarta disparadores y SQL a mano; menos portable (RNF-26); un chequeo para cada tabla nueva |
| | Huella lógica (filas y `rowid` máximo de cada tabla, o un volcado) | Puede ignorar las tablas técnicas | Más código; filas y `rowid` no ven un `UPDATE` |
| | `PRAGMA data_version` o `total_changes()` | Sin tablas nuevas | Se reinician con el proceso y cuentan también las métricas y el registro de copias |
| | Fecha del archivo de la base | Lo más simple | Con WAL no dice nada fiable; también cambia con las métricas |
| Quién la dispara a su hora | **Un solo temporizador dentro del servidor, hasta la próxima tarea** | Las horas viven en Administración; un `setTimeout` dormido no usa CPU | Un temporizador (justificado en §6) |
| | Temporizador fijo de systemd | Fuera del proceso | No puede seguir un valor de Administración sin que el contenedor escriba unidades de la máquina |
| | Latido de systemd cada 15 min | Las horas en la aplicación | 96 arranques por día para casi nada; otro temporizador en la máquina |
| | Colgarse de los pedidos (como el primer pedido del día, ADR-0037) | Sin reloj | Al cierre y después no llega ningún pedido: la copia de cierre y la prueba no saldrían hasta el día siguiente |
| Tipos de copia | **Sueltas en la carpeta del ambiente, el tipo en el nombre** | Retención con un filtro por nombre; quien mira ve todo por fecha | Unas 45 copias juntas |
| | Subcarpetas por tipo | Separadas a la vista | Mover entre carpetas al cambiar de tipo |

**Verificación del comportamiento de Google** (documentación oficial y foros, y la sonda con un cliente real, §13):
- `drive.file` es **no sensible**: «crear archivos nuevos de Drive, o modificar los que el usuario abre con la
  aplicación o le comparte con Google Picker» (*Choose Google Drive API scopes*). Lo que la aplicación crea es suyo;
  no ve nada más.
- Un cliente en «Testing» da tokens de refresco que vencen a los 7 días; publicado y con alcances no sensibles no
  pasa por la revisión (ADR-0031 §1).
- **Elegir una carpeta con Picker:** la documentación no dice qué acceso da; los foros se contradicen. No es la
  decisión.
- **Límite por proyecto:** no está documentado; con la sonda, otro proyecto con la misma cuenta no ve la carpeta
  ni la marca (404) y la lista sale vacía (§13). Por eso, un **proyecto de Google Cloud por aplicación y ambiente**.
- **Borrar** (*Files: delete*): «borra para siempre un archivo del usuario, sin pasar por la papelera». Con
  `drive.file` la aplicación puede borrar lo que creó: también quien robe su token.
- **Revisiones** (*Revisions*, `keepForever`): guarda para siempre una versión vieja del **contenido** de un
  archivo, como mucho 200 por archivo; no impide borrar el archivo. No protege las copias.
- **Archivos:** `sha256Checksum` (lo informa, según la sonda, §13), `md5Checksum` y `size` se leen después de subir;
  `appProperties` guarda datos privados de la aplicación en cada archivo.
- **Con un cliente real** (la sonda, §13; [resultados](../analisis/sonda-google-drive.md)): mover la carpeta no le quita el acceso; Drive informa `sha256Checksum`;
  una copia hecha a mano con «Hacer una copia» no la ve (404 al pedirla, al listarla y al mandarla a la papelera).

## Decisión
1. **Destino: el Google Drive del responsable, con `drive.file`.** La aplicación trabaja siempre con la base del
   servidor; Drive es solo la copia: ninguna pantalla depende de Google. El código de Drive vive en
   `src/backend/backup/drive/` (token de acceso, carpeta, marca, subir, listar, bajar, mandar a la papelera), con una
   frontera angosta. **No hay interfaz genérica de «proveedor»** hasta que exista un segundo proveedor (Constitución
   12.4); candidatos: Backblaze B2 o Cloudflare R2.

2. **Aislamiento en cuatro capas, de la más fuerte a la más débil:**
   1. **Capa 1 — la hace cumplir Google:** un **proyecto de Google Cloud por aplicación y ambiente**, con su cliente
      OAuth (el del ingreso de ese ambiente). Con `drive.file`, producción no puede leer ni escribir lo de pruebas ni
      lo de otro proyecto, ni por error.
   2. **Capa 2 — el árbol:**
      ```
      Mi unidad/
      └── copias-de-seguridad/                        el responsable, una vez
          ├── ferrebress/                             el responsable, una vez por aplicación
          │   ├── produccion/                         la crea el servidor de producción; el responsable la mueve acá
          │   │   ├── marca-ferrebress-produccion.json
          │   │   ├── ferrebress-produccion-2026-12-20T0600Z-diaria.db.gz
          │   │   ├── ferrebress-produccion-2026-12-20T0600Z-diaria.json
          │   │   ├── ferrebress-produccion-2026-12-20T1200Z-frecuente.db.gz  (+ .json)
          │   │   ├── ferrebress-produccion-2027-01-01T0600Z-anual.db.gz      (+ .json)
          │   │   └── …
          │   ├── resguardo-produccion/               el responsable: copias hechas a mano en Drive (§11.6);
          │   │                                       la aplicación no las ve ni las puede borrar
          │   └── pruebas/                            la crea el servidor de pruebas
          │       └── …
          └── otro-proyecto/
              └── produccion/
      ```
      Nombres estables y para máquinas: minúsculas, sin acentos, kebab-case. La aplicación es el `APP_NAME` de
      `deploy/app.conf` y el ambiente, `produccion` o `pruebas`; llegan al contenedor por el Quadlet, no por `env`
      (los dos los pone el instalador con `--ambiente`), así editar `env` nunca los cambia. Sin ellos, Administración dice que las
      copias no están configuradas. La aplicación encuentra su carpeta por su id; el responsable no la renombra.
   3. **Capa 3 — la marca:** al crear su carpeta, la aplicación escribe `marca-<app>-<ambiente>.json`
      (`{ "app", "environment", "installId", "createdAt", "format": 1 }`; `installId` es un UUID v7 guardado en la
      base). **Antes de cada copia** la lee; si falta o no coincide la aplicación o el ambiente, no sube nada y abre una anomalía.
      Otro `installId` con la misma aplicación y ambiente (una restauración en otra máquina) se acepta y se registra
      en la fila de la copia (`backup_run.mark_install_id`).
   4. **Capa 4 — el nombre:** `<app>-<ambiente>-<AAAA-MM-DD>T<HHMM>Z-<tipo>.db.gz` (`.inc.gz` una incremental, §18), con la hora UTC del comienzo y el
      tipo (`frecuente`, `diaria`, `semanal`, `mensual`, `anual`, `manual`), y su `.json` al lado. Uno que termina en
      otro lado sigue diciendo de dónde es; el script de restauración lo comprueba.

3. **Conectar Google Drive** (pestaña Copias de seguridad, permiso `backups.drives`, con
   confirmación, ADR-0047 §8):
   1. «Conectar Google Drive» lleva al consentimiento de Google con el cliente del ingreso, `openid`, `email` y
      `drive.file`, `access_type=offline` y `prompt=select_account consent`. El estado de la ida queda atado a la sesión, sirve una
      vez y vence en pocos minutos. Google vuelve a `/api/backup/drive/callback`, otra dirección de vuelta del mismo
      cliente, y la vuelta termina en `/backups` con `?drive=connected`, `otherAccount`, `sameAccount`, `noPlace` o `notConnected`.
   2. El **servidor** canjea el código directo con Google: nadie ve ni escribe el token de refresco. Solo acepta si
      el correo verificado del token de identidad es `OWNER_EMAIL` o el de otro SuperAdministrador (§16); si no, revoca lo recibido, no guarda nada y
      muestra «Esa cuenta de Google no puede guardar las copias: tiene que ser la de un SuperAdministrador de Ferrebress.», sin decir cuál. Una sesión robada no puede mandar las copias a otro Drive.
   3. El token se guarda en `data/secrets/drive-token` (600, fuera de la base, ADR-0049; los de otros Drives, §16): nunca entra en una copia.
   4. Sin carpeta, la crea en la raíz de Mi unidad como `<ambiente>`, con la descripción «Copias de `<app>`
      `<ambiente>`: moverla a copias-de-seguridad/`<app>`/», escribe la marca y guarda el id. La pestaña pide
      «Mové la carpeta `<ambiente>` a copias-de-seguridad/`<app>`/ en tu Drive», con un enlace, hasta la primera
      copia buena. Moverla no le quita el acceso: `drive.file` es por archivo, no por lugar (la sonda lo comprobó, §13).
   5. Reconectar usa la carpeta guardada si la ve con su marca correcta; si no, la que esa cuenta ya tiene con esa marca (un servidor nuevo, con la base
      vacía, §12); crea otra solo si no hay ninguna.
   - **Desconectar** (mismo permiso, con confirmación) revoca el token, borra el archivo y deja de copiar; lo que
     está en Drive queda. Si Google responde `invalid_grant` (el responsable sacó el acceso), hace lo mismo. Desconectar a
     mano deja un aviso; el corte de Google abre una anomalía (§11.10).

4. **Qué lleva una copia y qué pasa al restaurar:**
   - **`<nombre>.db.gz`:** la base tomada con `VACUUM INTO` (consistente, sin parar el servidor) en
     `data/backup-tmp/`, comprobada con `PRAGMA integrity_check` y `PRAGMA foreign_key_check`, comprimida con el
     `zlib` de Node (sin librería nueva). Nunca se copia el archivo de la base.
   - **`<nombre>.json`** (metadatos, sin datos del negocio): `format`, `app`, `environment`, `installId`,
     `createdAt`, la última migración aplicada, `sha256` y tamaño del `.db.gz`, tamaño sin comprimir, la cantidad
     de filas de cada tabla y el final de la cadena de la auditoría (`audit: { seq, hash }`, ADR-0050 §6). El `sha256` va
     también en `appProperties` del archivo en Drive, con el SHA-256 de la toma y lo que la retención le da (§7), para
     rearmar `backup_run` (§9.4).
   - **No lleva**, con su motivo:
     | Qué | Por qué |
     |---|---|
     | Fotos de productos, logos, documentos, planillas y capturas | Van aparte y solo si se eligen (§17); sin eso, se vuelven a sacar o a pedir |
     | Fotos de ejemplo de la prueba de IA | Nunca salen del servidor, salvo hacia los proveedores que se prueban |
     | Secretos (`env`, `data/secrets/`, los del despliegue) y configuración del servidor | `env` lo vuelve a cargar el instalador; los de `data/secrets/` se cargan de nuevo desde Administración o se reconecta Drive (ADR-0049). Los ajustes públicos (`CONTACT_EMAIL`, `GITHUB_ISSUES_REPO`) están en la base y vuelven con ella |
     | Código y parsers | Están en GitHub |
     | Reportes | Salen de la base (ADR-0039) |
     | Registros del servidor y avisos sin mandar | No hacen falta para seguir trabajando |
   - **Solo los datos del negocio:** en la toma, antes de comprobarla, la aplicación **vacía** (`DELETE`, sin borrar
     la tabla) las tablas técnicas y borra sus filas de `sqlite_sequence`, y compacta la toma (`VACUUM`). El esquema
     queda entero: la base restaurada abre con todas sus tablas y las técnicas empiezan vacías.
     - Técnicas: las métricas (`metric_hour`), las tareas del día (`daily_run`), los arranques (`server_run`), las
       sesiones y el estado de ingreso y confirmación (`session`), las llaves de acceso de los
       celulares (`passkey`), los celulares de los empleados y los enlaces de sus recibos (`payslip_phone` y `payslip_link`, ADR-0063), `idempotency`, `backup_run`, la tabla de «Avisos por permiso» (`permission_notice`) y
       toda otra que no sea un dato del negocio. No volver a traer sesiones ni llaves viejas es además más seguro:
       después de restaurar, todos vuelven a entrar y vuelven a registrar el celular, y un celular dado de baja
       después de la copia no vuelve.
     - **No son técnicas** `kysely_migration` y `kysely_migration_lock`: quedan con sus filas, porque dicen qué
       migraciones tiene la copia (§12). El registro de actividad (ADR-0050) es un dato del negocio.
     - **La lista vive en `src/backend/backup/tableKinds.ts`:** cada tabla está como `business` o `technical`, y
       `tableKinds.test.ts` falla si una tabla del esquema migrado no está en la lista, así una tabla nueva no se
       olvida.
   - **Una base restaurada sin sus archivos** (en una máquina nueva) arranca limpia: al arrancar, toda fila que nombra
     un archivo que no está en el disco queda sin él. Un producto o un cliente sin foto se ve como uno que nunca tuvo
     (el lugar de la foto vacío, como hoy), una captura que falta no se muestra, sin errores ni pantallas rotas. Una
     lectura de documento que esperaba confirmación se descarta (su foto no está: **se pierde**, hay que volver a
     sacarla) y una planilla pendiente se descarta con su anomalía cerrada (RNF-30); rigen los precios de la última
     planilla procesada, que están en la base. Cómo se construye, en el plan.
   - En la misma máquina (volver a un punto anterior), los archivos siguen en el disco; los que ya nadie nombra los
     borra la tarea diaria (ADR-0026 §7).
   - ADR-0026 §2 no cambia: las fotos de documentos siguen sin ir a los respaldos.

5. **Dónde quedan (3-2-1, dicho como es):** la base viva en el servidor y las copias en Drive, fuera de Oracle; más,
   si el responsable las hace (recomendado, no lo controla el sistema), las copias a mano en
   `resguardo-<ambiente>/` (§11.6), que la aplicación no puede borrar. **No hay copias locales en el servidor**
   (decisión del responsable): restaurar siempre baja la copia de Drive. Las copias de `switch.sh` (`~/backups/`,
   fuera del alcance del contenedor) siguen siendo las de antes de cada cambio de versión.

6. **Cuándo: en el horario del local, con un solo temporizador.** Los datos solo cambian con el local abierto
   (`activity.byHour`, RNF-20: lunes a viernes de 9 a 17): una copia de madrugada no agrega nada.
   - **El horario del local** (días y horas de apertura y cierre, hora de Argentina) es un ajuste de Administración
     (RF-CF-04, inicial lunes a viernes de 9 a 17); la ventana de servicio de RNF-16 es ese horario con su margen. Hoy
     está escrito solo en RNF-16, sin ajuste en el código: esta ampliación lo crea. Las copias lo siguen: no tienen un
     horario propio.
   - **Copias frecuentes:** cada N horas desde la apertura, mientras el local está abierto (con 2 horas y de 9 a 17:
     11, 13 y 15). La pérdida máxima (RPO) es N horas dentro del horario.
   - **Copia de cierre:** a la hora de cierre más un margen (inicial 15 minutos, para lo que se carga al final), **todos
     los días**, también los que el local no abre (esos días, a la hora de cierre más tardía del horario). Es la más importante: tiene el día
     entero. Una frecuente que cae dentro del margen del cierre no se hace.
   - **Se saltea si no hubo cambios** desde la última copia buena (un domingo, un feriado, una mañana sin ventas):
     queda en `backup_run` como «Sin cambios desde la copia de las 15:00», sin aviso. La copia de cierre de todos
     los días hace que una venta cargada un día cerrado igual quede copiada esa noche.
   - **Cómo se sabe si hubo cambios:** cada copia programada toma la base (`VACUUM INTO`), deja solo los datos del
     negocio (§4: vacía las técnicas y compacta) y calcula el SHA-256 de esa toma **sin comprimir**; ese valor queda
     en `backup_run` y en el `.json`, al lado del SHA-256 del `.db.gz`. Si es igual al de la última copia buena,
     borra la toma, no sube nada y anota «sin cambios». Como la toma no lleva métricas, sesiones ni tareas, un día
     cerrado en que solo se escribieron métricas no hace copia. Cuesta una toma y una compactación cada N horas:
     unos segundos.
     - **Verificado** con el SQLite que usa la aplicación (3.54.1, por better-sqlite3): para los mismos datos del
       negocio, la toma vaciada y compactada da el mismo archivo byte por byte, aunque entre una y otra cambien las
       métricas y las sesiones, después de un checkpoint del WAL y de cerrar y volver a abrir la base; un cambio
       real da otro archivo. Hace falta borrar también las filas de las técnicas en `sqlite_sequence`: si no, el
       contador de una tabla técnica cambia el archivo. SQLite no promete que el archivo salga igual: si una versión
       nueva lo cambiara, el error es hacer una copia de más, nunca saltear una con cambios.
   - **La prueba de restauración** (§10) corre después del cierre: M minutos después de la hora de cierre (inicial
     60), el día que toca según «cada cuántos días».
   - **Un solo `setTimeout` hasta la próxima tarea que toca** (la próxima copia o la próxima prueba, la que llegue
     antes); al dispararse hace lo que toca y se vuelve a armar. También se arma al arrancar, al terminar una tarea y
     al cambiar un ajuste o el horario. Al arrancar, lo que se pasó de hora (servidor caído o desplegando) se hace
     enseguida, si hubo cambios.
   - **Justificación (RNF-28):** la copia de cierre y la prueba de restauración caen cuando el local ya cerró y no
     llega ningún pedido: no hay evento del que colgarlas, y esperar al primer pedido del día siguiente deja la tarde
     sin copiar toda la noche. Las frecuentes sí podrían colgarse de los pedidos, pero el temporizador ya hace falta
     para las otras dos, y un solo mecanismo es más simple que dos. Un temporizador de systemd no puede seguir un
     valor de Administración sin que el contenedor escriba unidades de la máquina, y un latido cada 15 minutos hace
     96 arranques por día para casi nada. Es uno solo, que duerme hasta la hora; nunca uno que pregunta cada tanto.
   - **El temporizador no se detiene:**
     - Si falla al armarse (la base bloqueada) o una copia no puede ni empezar, vuelve a probar a los 5 minutos
       (`securityLimits.backupTimerRetryMinutes`), solo mientras falla, y hace enseguida la copia que se pasó de hora.
     - Cada falla va a Anomalías como error inesperado (ADR-0052 §4). Si falla durante el umbral de cambios sin copiar
       y alguien hizo algo desde la última copia buena, abre «Hay cambios sin copiar» (§11.10).
     - Una copia o una prueba que no pudo ni anotar cómo terminó se cierra como fallida al volver a armarse: no
       ocupa el lugar de las siguientes.
     - Sin ninguna copia ni prueba programada todavía (servidor nuevo o base restaurada), toca desde la primera hora
       después de arrancar.
   - Una sola tarea a la vez: `INSERT` condicional en `backup_run` (como `daily_run`, ADR-0037); con dos instancias
     (producción, ADR-0021) la hace una.
   - **«Hacer una copia ahora»** corre lo mismo, después de responder (tipo `manual`), aunque no haya cambios.
   - **Excepción a RNF-16** (aprobada por el responsable): RNF-16 deja el mantenimiento fuera de la ventana de
     servicio, y las frecuentes y la de cierre corren dentro, mientras se puede estar vendiendo. `VACUUM INTO` lee la
     base unos segundos sin frenar a quien escribe (WAL); las comprobaciones corren sobre la copia y la compresión y
     la subida, en segundo plano. Perder las ventas del día pesa más que unos segundos de lectura.

7. **Retención: abuelo-padre-hijo más la anual legal.** Tipo de una copia programada: la de cierre es `anual` si no hay
   una anual buena de ese año; si no `mensual` (del mes), `semanal` (de la semana, lunes a domingo) o `diaria` (del
   día). Las del horario son `frecuente`. Si la de cierre falla, la siguiente buena toma el tipo; si se saltea por no
   haber cambios, el tipo pasa a la próxima de cierre que se haga (la del día 1 que no tuvo cambios deja la mensual al
   día siguiente). Con la copia de cierre apagada, el tipo lo toma la primera copia buena del día. Un tipo que se guarda
   0 veces no se hace (pruebas: sin anuales ni mensuales). Días, semanas, meses y años son los de Argentina.
   Se guardan las últimas N de cada tipo y
   las anuales, N años (§8); al terminar cada copia buena (nunca si falló), la aplicación manda a la papelera de Drive las
   que sobran (la papelera las guarda 30 días: un error de la aplicación se deshace desde Drive).
   - **Nunca borra antes de tiempo una anual,** ni la última copia buena, ni nada que no sea suyo, de su
     aplicación y ambiente. Bajar un número de retención rige para las copias que se hagan desde ese momento: las
     que ya están siguen guardadas el tiempo que tenían (cada copia guarda en `backup_run` y en Drive lo que le tocó).
     Subirlo alarga también las que ya están.
   - **Con el reloj del servidor adelantado** no se borra ninguna anual antes de tiempo (RNF-33). Cuando el reloj vuelve,
     las copias y las pruebas fechadas en el futuro no cuentan como la última (ni para la próxima, ni para «sin
     cambios», ni para la prueba de restauración) y son las primeras en salir: nunca sale la más reciente.
   - **Un piso, pase lo que pase:** entre dos copias programadas, o dos pruebas, pasan de verdad por lo menos 30 minutos
     (`backupFloorMinutes`), también si la aplicación se reinicia (`backup_turn`); si el reloj de las copias vuelve
     a pedir la misma, el doble cada vez, hasta un día, y queda en Anomalías como un error inesperado.
   - **Aviso antes de borrar una anual:** en cada copia programada (también en las que se saltean por no tener
     cambios) la aplicación mira si alguna anual vence dentro de N días (§8, inicial 30). Si es así, abre una sola vez
     un aviso de «Avisos por permiso», en la pestaña Copias de seguridad y para todos los que tienen `backups.view`:
     «Dentro de N días se borra la copia anual de `<año>`. Si la necesitás, guardala a mano.» Aunque el aviso
     desaparezca antes (`noticeDays`), el estado de la pantalla muestra la próxima anual que se borra y cuándo.
   - **Qué se pierde al borrar una anual:** poco. La base viva guarda toda la historia (ventas, movimientos y precios
     para siempre, RNF-01), así que lo que se va es solo la foto de ese día: los datos que después se suprimieron a
     pedido (que de todas formas no deben volver, §11.7) o que se corrigieron a mano. Las ventas del año siguen en la
     base y en las copias nuevas.
   - **Pruebas también hace copias,** con retención corta y sin anuales: así se prueba el camino de producción sin
     juntar años de datos inventados.

8. **Ajustes en Administración** (RF-CF-04): permiso `backups.settings`, confirmación y un aviso de «Avisos por
   permiso» en cada cambio (§11.10). Los mínimos y máximos son de seguridad: viven en el archivo de configuración de
   seguridad (`src/shared/security/securityLimits.ts`, RF-CF-17, ADR-0049 §6), cada uno con su nombre y una línea de
   para qué sirve, y se cambian por PR. Cada servidor tiene su base; el inicial
   depende de `BACKUP_ENVIRONMENT`.
   | Ajuste | Inicial producción | Inicial pruebas | Mínimo | Máximo |
   |---|---|---|---|---|
   | Lo máximo que se puede perder (RPO): cada cuántas horas se hace una copia en el horario del local | 2 | 8 | 1 | 8 |
   | Hacer la copia de cierre | Sí | Sí | — | — |
   | Minutos después del cierre para la copia de cierre | 15 | 15 | 0 | 120 |
   | Saltear una copia programada si no hubo cambios | Sí | Sí | — | — |
   | Copias incrementales entre una completa y otra (§18) | No | No | — | — |
   | Cada cuántos días se hace una copia completa, con las incrementales | 7 | 7 | 1 | 30 |
   | Copias frecuentes que se guardan | 8 | 0 | 0 | 48 |
   | Copias diarias que se guardan | 7 | 3 | 1 | 60 |
   | Copias semanales que se guardan | 4 | 1 | 0 | 52 |
   | Copias mensuales que se guardan | 12 | 0 | 0 | 120 |
   | Años que se guarda cada copia anual | 10 | 0 | 10 en producción, 0 en pruebas | 30 |
   | Días de aviso antes de borrar una copia anual | 30 | 30 | 7 | 90 |
   | Copias hechas a mano que se guardan | 3 | 1 | 0 | 20 |
   | Cada cuántos días se hace la prueba de restauración | 7 | 7 | 1 | 30 |
   | Minutos después del cierre para la prueba de restauración (después de la copia de cierre) | 60 | 60 | 15 | 600 |
   | En cuánto tiempo hay que volver a andar (RTO), en minutos: avisa si la prueba de restauración (las dos copias juntas) tarda más | 120 | 120 | 5 | 240 |
   | Copiar las fotos de productos y los logos; los documentos leídos; las planillas; las capturas (uno cada uno, §17) | No | No | — | — |
   | Espacio libre mínimo en el servidor para armar una copia | 10 % | 10 % | 5 % | 50 % |
   | Aviso si una copia cambia de tamaño más que | 50 % | 50 % | 10 % | 500 % |
   - «Hay cambios sin copiar» avisa al doble del RPO (`uncopiedAlertHours`): sin ajuste propio.
   - El horario del local se cambia en su propio ajuste (RF-CF-04) y su cambio también deja aviso a quienes tienen
     `backups.view`. La prueba de restauración siempre queda después de la copia de cierre.
   - Los máximos y mínimos de seguridad: con cambios, al menos una copia cada 8 horas dentro del horario y una cada
     día (la de cierre corre todos los días aunque el horario quede vacío o se apague la copia de cierre: entonces
     corre a las 23:00), al menos una diaria, anuales al menos 10
     años en producción, y la prueba al menos una vez por mes. Una sesión robada con el permiso no puede dejar el
     sistema sin copias ni sin las legales.

9. **Pasos de cada copia:**
   1. Comprueba la marca (capa 3) y el espacio libre (§8).
   2. Toma la base, vacía las tablas técnicas y compacta (§4), y calcula su SHA-256; si es igual al de la última
      copia buena, termina «sin cambios» (§6). Si no, la comprueba (`integrity_check`, `foreign_key_check`), arma el `.json` y comprime.
   3. Calcula el SHA-256 del `.db.gz` y lo sube con subida reanudable de la API de Drive v3 por HTTPS (`fetch`, sin el
      SDK de Google; token de acceso solo en memoria). Después lee del archivo en Drive `size`, `md5Checksum` y, si
      está, `sha256Checksum`, y los compara con los del archivo local; si no coinciden, lo manda a la papelera y la
      copia falla. Sube el `.json`.
   4. Lista la carpeta y la compara con las copias que la base registra como guardadas: una que falta sin que la
      aplicación la haya sacado abre la anomalía «Falta una copia en Drive» (§11.6). Si `backup_run` está vacío (después de restaurar,
      porque la toma no lo lleva), primero lo vuelve a armar con la lista de Drive (nombres y `appProperties`).
   5. Retención (§7).
   - Reintenta tres veces con espera creciente ante errores de red o 5xx; si igual falla, no borra nada, lo registra y
     abre una anomalía. La siguiente es la que toca.

10. **Prueba automática de restauración** (cada N días, §8): prueba **dos copias**: la última
    buena y **la más vieja que se guarda** (casi siempre, la anual más vieja); si son la misma, una sola vez. Antes de
    bajar nada pide el espacio libre mínimo de §8 (si falta, falla con «No hay lugar en el servidor…»). A cada una: la
    baja de Drive; antes de descomprimirla comprueba que su `.json` sea de formato 1 y diga esta aplicación y este
    ambiente (si dice otro, cuenta como una copia cambiada), y que su SHA-256 sea el del `.json` y el que guarda
    `backup_run` (quien tiene el token de Drive puede cambiar la copia y su `.json` juntos; la base en uso no). La
    descomprime en `data/restore-test/` sin pasar del tamaño sin comprimir del `.json`, que a su vez tiene un tope
    (`securityLimits.restoreDatabaseBytes`, 4 GiB, para que una copia mala no llene el disco; pasarlo es una copia
    dañada), corre `integrity_check` y `foreign_key_check`, compara la última migración y la cantidad de filas de cada tabla con el
    `.json` y **corre sobre esa copia temporal las migraciones que le falten hasta el esquema de hoy** (las mismas
    del arranque, `migrate.ts`). Así se prueba que la copia más vieja todavía se restaura con la aplicación de hoy,
    después de todos los cambios de esquema desde que se hizo, y una migración que falla con datos viejos se ve
    antes de una restauración real. Mide cuánto tardaron las dos juntas (el umbral de §8 es para las dos) y borra lo
    bajado. Si una falla, abre una anomalía para quienes tienen
    `backups.view` que dice cuál y por qué en palabras simples («La copia anual de 2027 no se pudo poner al día con
    la versión de hoy»); si tardan más que el umbral, otra (§11.10). El resultado se ve en Administración. Es la prueba
    de que una copia sirve: una copia nunca restaurada no es una copia.

11. **Prácticas de una empresa que depende de su software:**
    1. **Pérdida máxima (RPO) y tiempo de recuperación (RTO):** el RPO es «cada cuántas horas» dentro del horario del
       local (inicial 2 h, como mucho 8 h) y, fuera del horario, nada: la copia de cierre tiene el día entero. El RTO objetivo es la
       referencia de RNF-16 (2 horas, `downtime.restore`); la prueba automática mide su parte (bajar y comprobar) y el simulacro a mano, la restauración entera.
    2. **3-2-1:** la base viva y Drive fuera de Oracle (§5); más, si el responsable las hace, las copias a mano que la
       aplicación no puede borrar (punto 6). Sin copias locales (decisión del responsable).
    3. **Copia consistente y comprobada antes de subir:** `VACUUM INTO`, `integrity_check` y `foreign_key_check`
       (§4).
    4. **Suma de control:** SHA-256 guardado en el `.json`, en `appProperties` y en `backup_run`; después de subir, se
       compara con lo que informa Drive (§9) y la prueba de restauración lo vuelve a comprobar bajando la copia
       (§10).
    5. **Prueba de restauración automática y simulacro a mano:** §10, y `sudo deploy/backup-restore.sh probar
       <copia>` por SSH, que restaura en una carpeta aparte sin tocar la base viva. Recomendado: un simulacro entero
       cada 6 meses, anotando cuánto tardó.
    6. **Contra borrar o pisar copias (un *ransomware*, un token robado):**
       - Lo que permite `drive.file`: el token solo alcanza las copias de su ambiente, no el resto del Drive ni otros
         proyectos; **pero con él se pueden borrar para siempre** (`files.delete`). Las revisiones con `keepForever`
         protegen versiones viejas del contenido, no el archivo: no sirven acá. Cada copia es un archivo nuevo
         (nunca se pisa una existente), así que pisar es borrar.
       - La aplicación nunca borra antes de tiempo una anual ni la última buena (§7), y lo que saca va a la papelera
         (30 días).
       - **Alertas:** una copia que falta sin que la aplicación la haya sacado (§9.5), y cambios sin copiar hace
         más que el umbral (§8).
       - **Riesgo que queda:** quien entra al servidor (o a la cuenta de Google) puede borrar todas las copias de Drive.
         **Recomendación al responsable (no la controla el sistema):** cuando la aplicación hace una copia mensual o anual, deja un
         aviso en la aplicación («Hay una copia mensual nueva: copiala a resguardo-produccion»), y quien tiene el
         permiso la copia en Drive, con la cuenta del responsable,
         con «Hacer una copia» a `copias-de-seguridad/<app>/resguardo-<ambiente>/`. Esa copia la crea Drive, no la
         aplicación: con `drive.file` la aplicación no la ve ni la puede borrar (la sonda recibió 404 al pedirla, al listarla y al mandarla a la papelera, §13; [resultados](../analisis/sonda-google-drive.md)). El paso
         siguiente, si se quiere quitar la mano, es un segundo destino con bloqueo de objetos (Backblaze B2 o
         Cloudflare R2, centavos por mes para estas copias): «Se revisa si».
    7. **Privacidad y supresión (Ley 25.326, art. 16):** un dato personal suprimido sigue en las copias hasta que
       vencen, y Privacidad lo dice (CU-20). No hay un registro de supresiones (decisión del responsable: se verá
       cuando haga falta): **después de restaurar, la guía de restauración pide revisar a mano** los pedidos de
       supresión hechos después de la fecha de la copia y volver a borrar a esas personas. La supresión no corre si
       una obligación legal manda conservar el dato (art. 16 inc. 5), y las anuales se guardan por las obligaciones
       del punto 8.
    8. **Conservación legal (orientación, no asesoramiento legal):** el Código Civil y Comercial, art. 328, pide
       conservar diez años los libros, los registros y la documentación respaldatoria de quien lleva contabilidad
       (art. 320); el Decreto 1397/79, art. 48 (reglamento de la Ley 11.683), pide conservar los comprobantes de las
       operaciones hasta cinco años después de la prescripción del período fiscal, que la Ley 11.683, art. 56, fija en
       cinco años para los inscriptos (diez para los no inscriptos). Ferrebress no es la contabilidad del negocio,
       pero sus ventas, compras y pagos son registros de las operaciones: **las anuales se guardan 10 años** (inicial y
       mínimo en producción). El responsable lo confirma con su contador.
    9. **Quién hizo qué, por el módulo de auditoría** (RNF-25, [ADR-0050](0050-auditoria.md)): lo que hace una persona
       con las copias queda en la auditoría como cualquier otra acción, con la línea `audit(...)` de su ruta: cambiar
       un ajuste o el horario del local, conectar o desconectar Drive y pedir una copia a mano. Lo que hace el sistema
       (cada copia, cada prueba de restauración, Drive cortado por Google) no es una acción de una persona: queda en
       `backup_run` y, si falla, en las anomalías de §11.10. Este módulo no tiene un registro propio.
       - **`backup_run` no es auditoría:** es el estado de las operaciones (cada copia, prueba y restauración, con
         su resultado, tamaño y sumas de control) que necesitan la pantalla, la retención y el
         temporizador. Administración muestra de ahí las últimas operaciones.
       - **La restauración por SSH** no pasa por un pedido de la aplicación y no se audita (ADR-0050 §12): el script
         deja en `backup_run` una fila de restauración marcada «sin avisar» (qué copia, la base de antes, cuándo y que
         fue por la terminal del servidor). Al arrancar, la aplicación abre el aviso de §11.10 y la marca avisada.
    10. **Monitoreo: anomalías y avisos dentro de la aplicación**, para **todos** los que tienen `backups.view`,
        no solo para quien hizo algo: así los demás ven lo que hace una sesión robada.
        - **Anomalías** (lo que falló o no debió pasar), tipos de «Anomalías por permiso» ([ADR-0052](0052-anomalias-por-permiso.md)) que se ven con
          `backups.view`: una copia que falla (también por la marca o por falta de espacio); cambios sin copiar hace
          más que el umbral (§8); el tamaño de una copia que salta, sobre todo si **achica** (datos perdidos o
          cifrados por un ataque); una copia que desapareció de Drive sin que la aplicación la sacara; Drive
          desconectado por Google (`invalid_grant`); la prueba de restauración que falla o tarda. Una anomalía queda
          hasta que alguien con el permiso la marca revisada: no vence sin verse.
          - Cada copia o prueba que falla abre la suya; sin Drive conectado, una sola hasta que una copia salga bien.
          - Drive que falla al mirar la carpeta después de una copia buena no es una copia que falló: queda en el
            registro de operaciones.
          - Abrir la anomalía nunca frena ni cambia el resultado de la copia.
        - **«Avisos por permiso»** (lo informativo; ADR-0047 §9, tabla `permission_notice`, tipos en
          `src/shared/notices/noticeKinds.ts` con el permiso `backups.view`, abiertos con `openNotice`): una copia anual que se borra pronto; el recordatorio mensual para
          `resguardo-produccion/`; un ajuste cambiado (con quién y el valor anterior y el nuevo, también del horario
          del local); Drive conectado o desconectado por una persona; la restauración hecha por SSH. Aparecen arriba
          de esa pantalla y desaparecen solos a los `noticeDays` días (inicial 7, entre 1 y 60), sin botón.
        - Lo que dura más que un aviso lo sigue mostrando el estado de la pantalla (RF-CF-12): la última copia buena,
          los cambios sin copiar, la última prueba, la próxima anual que se borra y la última mensual o anual para
          resguardar.
        - Sin datos del negocio ni secretos en el texto.
    11. **Procedimiento escrito y separación de funciones:** la restauración es por SSH, por el responsable,
        con la guía (§12), o desde la pantalla con un permiso exclusivo (§20). Quien administra las copias en
        la aplicación no puede pisar la base.
    12. **Cifrado:** en tránsito, siempre HTTPS con certificado verificado. **En reposo, sin cifrar en el MVP**
        (decisión del responsable): Google cifra sus discos, pero quien entra a la cuenta ve los datos. Brecha
        conocida; el plan está en «Se revisa si».

12. **Restaurar por SSH** (guía nueva «Restaurar una copia de Drive» en
    [`deploy/oracle/README.md`](../../deploy/oracle/README.md)). `deploy/backup-restore.sh` corre, dentro del
    contenedor, `APP_RESTORE_COMMAND` (clave nueva de `deploy/app.conf`; Ferrebress:
    `node /app/dist/backend/backupRestore.js`):
    - `lista`: las copias buenas de Drive, con fecha, tipo y tamaño.
    - `probar <copia>`: el simulacro, en una carpeta aparte, con las comprobaciones de §10.
    - `--instalacion <nombre> <copia>`: el nombre de la instalación (ADR-0057 §2) va siempre; si no es el de esta, o
      falta, frena sin tocar nada. Con el espacio libre mínimo de §8 (si falta, no baja nada), la baja de Drive y la
      comprueba como §10:
      el nombre (capa 4) y lo que dice su `.json` (otra aplicación u otro ambiente se rechazan, aunque el nombre sea
      de este), el SHA-256 contra el `.json` y contra el que guarda `backup_run` de esa copia, cuando este servidor la
      subió (en una máquina nueva solo queda el del `.json`), el tamaño, `integrity_check` y la migración (abajo).
      Las cuentas que en la base en uso están sacadas y en la copia no **siguen sacadas**: la restaurada recibe su
      `removed_at` y pierde sus roles, como al sacarlas. Los cambios de roles y permisos posteriores a la copia
      quedan como en ella: la terminal los lista, por nombre de perfil y nunca por correo, para revisarlos en
      Administración, y el aviso de la restauración dice cuántos son. **Riesgo aceptado por el responsable (2026-12-28,
      auditoría S11, SRV-3):** a quien se sacó y se volvió a autorizar después de la copia le vuelven los atajos de
      teclado y las preferencias que tenía en ella. Después para el servicio, deja la base de antes
      al lado (`<base>.before-<fecha>`), pone la restaurada, borra `-wal` y `-shm`, deja la restauración en
      `backup_run` «sin avisar» (§11.9), arranca y espera la salud. `data/secrets/` y los archivos no se tocan. Por
      SSH no se puede avisar en vivo: al arrancar, la aplicación abre el aviso «Se restauró la copia `<nombre>`» (con
      cuántos cambios de roles y permisos quedaron como en la copia) para quienes tienen `backups.view`.
    - `--instalacion <nombre> desde-archivo <archivo.db.gz>`: lo mismo con una copia bajada a mano (por ejemplo,
      desde `resguardo-…/`), pasada por `scp` con su `.json` al lado, o traída con `bajar` (ADR-0057 §5).
    - **Si cambió el esquema:** las migraciones son solo hacia adelante (ADR-0021 §3).
      - Una copia **más vieja** que la versión de la aplicación se restaura y la ponen al día las migraciones de
        siempre al arrancar (`src/backend/db/migrate.ts`, `migrateToLatest`). La prueba automática ya corrió esas
        migraciones sobre una copia temporal, también sobre la copia más vieja que se guarda (§10).
      - Una copia **más nueva** (su última migración no la conoce la aplicación instalada) la rechaza el script antes
        de tocar nada: para restaurarla, primero se despliega una versión que conozca esa migración.
    - **Después de restaurar, a mano:** revisar en Administración los cambios de roles y permisos que listó la
      terminal, y los pedidos de supresión de datos hechos después de la fecha de la copia y volver a borrar a esas
      personas (§11.7).
    - En una máquina nueva: instalar con el cliente de Google del **mismo** ambiente, entrar con la cuenta del
      responsable y conectar Drive (el mismo proyecto vuelve a ver su carpeta, capa 1); después, `lista` y la copia.
    - Una copia de producción solo la baja el cliente de producción. Pruebas la rechaza siempre; se prueba y se
      restaura fuera de producción solo en preproducción ([ADR-0057](0057-preproduccion.md) §5).

13. **Probado con un cliente real** en pruebas, con la sonda `tools/drive-probe/` (C1): crear carpeta y marca,
    moverla, subir, listar, bajar, mandar a la papelera y borrar después de moverla; otro proyecto con la misma
    cuenta no ve la carpeta; la aplicación no ve una copia hecha a mano con «Hacer una copia»; Drive informa
    `sha256Checksum`; 40 MB suben en 4,7 s y bajan en 2,4 s. Los 17 puntos coinciden con este ADR. Qué se probó, cómo,
    qué no se probó y cuándo volver a correrla: [resultados](../analisis/sonda-google-drive.md).

14. **Un proyecto nuevo en el mismo Drive** (pasos reutilizables, en `deploy/README.md`): crear
    `copias-de-seguridad/<app>/`; para cada ambiente, un proyecto de Google Cloud con su cliente publicado y
    `drive.file`; copiar `src/backend/backup/`, poner `APP_RESTORE_COMMAND` e instalar con `--ambiente`; conectar Drive
    en la aplicación y mover la carpeta del ambiente; crear `resguardo-<ambiente>/` a mano.

15. **Un permiso por cada cosa** (RF-CF-30): `backups.view` (estado, lista, avisos y anomalías), `backups.copy`, `backups.settings` (también marcar
    revisadas las anomalías) y `backups.drives`. Los de copiar y ajustar necesitan el de ver y llevan `confirm`; los tres, `provenGiving`: ponerlos en
    un rol que alguien tiene, o dar un rol que los tiene, pide la huella. No son exclusivos, así se le puede dar «Ver las copias» a otra persona,
    pero de fábrica los tiene solo el SuperAdministrador, por código (`superAdministratorPermissions`). `backups.drives` sí es exclusivo: quien
    conecta un Drive decide quién recibe todos los datos del negocio, y un Administrador puede darse cualquier permiso que no lo sea (ADR-0064 §3).
    El permiso de antes (`backups.manage`) era exclusivo, sin filas en la base: partirlo no necesita migración, y volver a la versión anterior,
    tampoco (ignora los que no conoce).
16. **Varios Google Drive** (RF-CF-31). Cada copia va a todos los conectados, hasta `securityLimits.backupDrives` (3).
    - **De quién:** el primero, solo de `OWNER_EMAIL`, como siempre; los otros, de quien tiene `backups.drives` (exclusivo: un
      SuperAdministrador), que ya puede ver todo lo que hay en una copia. Así una sesión robada sigue sin poder mandarlas a cualquier Drive, y no
      hace falta la terminal para sumar uno. Antes de cada copia se vuelve a mirar: quien dejó de serlo no recibe más. Descartado: cualquier
      cuenta (todos los datos, a quien sea) y una lista en `env` (un paso por SSH por cada uno).
    - **Dónde se guarda cada cosa:** el primero, donde estaba (`backup_drive`, `data/secrets/drive-token`, las columnas de `backup_run`), así sigue andando sin
      reconectar y la versión anterior lo lee igual; los otros, en `backup_drive_more`, `drive-token-2` y `drive-token-3`, con su carpeta, su marca y
      su `installId`. En qué Drive está cada copia, o por qué no llegó, en `backup_drive_copy` (técnica: se rearma de cada Drive). La migración solo agrega.
      Al volver a la versión anterior se copia solo al primero. Lo que ve una cuenta (carpeta, marca, `.json`) no nombra a las otras.
    - **Una copia:** se abre cada Drive con su marca; los que fallan se anotan y se sigue. La misma toma se sube a los demás. Es buena si llegó a uno.
      Si ninguno la toma, falla con el motivo del primero. Sin cambios desde la última buena, se sube esa misma, con su nombre, a los Drives
      que no la tienen; si el `.db.gz` no sale igual (otra versión de Node), se hace una nueva para todos.
    - **Anomalías:** la de una copia que falta y la de Drive cortado dicen en cuál; una nueva, «Las copias no llegan a un Google Drive», una sola
      hasta que le llegue una.
    - **Retención, lo que falta y el orden de la carpeta**, por Drive, y solo en los que recibieron la copia. Uno recién conectado empieza con las
      copias de ahí en adelante: no se le pasan las viejas.
    - **Restaurar, probar y bajar:** de cualquiera que conteste; una que bajó distinta se busca en otro antes de rechazarla. La prueba de
      restauración empieza cada vez por otro Drive, así con el tiempo se prueban todos.
17. **Los archivos, si se eligen** (RF-CF-32; `backupFileKinds`): fotos y logos, documentos mientras se guardan, planillas y capturas.
    - **Incrementales por naturaleza:** se llaman por el hash de su contenido (ADR-0026 §6), así uno no cambia nunca y se sube una vez a cada Drive. Van en otra
      carpeta, `<app>-<ambiente>-archivos` (también se mueve a mano, una vez): adentro de la de las copias, la versión anterior no sabría leerla.
    - **Qué necesita cada copia lo dice su base** (las columnas que nombran archivos), y su `.json`, qué clases iban: no hace falta otra lista.
    - **Cuándo:** terminada la copia, también si no hubo cambios, hasta `securityLimits.backupFilesMinutes` (30 min); lo que falta sigue con la próxima. Una falla queda
      con su motivo en el renglón del Drive y no cambia cómo salió la copia.
    - **Cuándo se borra uno** (`freeFiles`): solo si se sabe que nadie lo necesita; lo que no se sabe, queda. Al hacer cada copia, antes de subir nada, se anota en cada
      Drive que esa copia está anotada (`backup_drive_noted`) y qué archivos necesita, de la primera a la última (`backup_drive_file`); las dos son técnicas. Va a la papelera si
      **todas** las copias que hay en la carpeta de ese Drive están anotadas y ninguna lo necesita, ni la última anotada. Con una sola copia de la que no se sabe (de antes
      de una restauración o de otro servidor), no se borra nada hasta que esa copia se vaya: después de restaurar puede quedar de más, nunca de menos. Las copias de antes de
      esta versión que la base conoce se anotan al migrar como que no necesitan ninguno: ningún archivo iba con ellas. Uno que una copia guardada
      necesita sube aunque el producto ya no lo tenga. Lo prueba una caminata al azar (`filesWalk.test.ts`): copias, fallas, restauraciones, y nunca falta nada.
    - **Qué hay en cada Drive lo dice su carpeta,** que se lista antes de subir: uno borrado o cambiado a mano se vuelve a subir, uno que la lista
      todavía no muestra se pregunta por su id (también una copia, antes de darla por perdida), y de uno repetido queda uno. Cada Drive tiene su propio tiempo.
    - **Límite conocido:** si un archivo se borra del servidor antes de haber podido subir, la copia queda sin él; la prueba de restauración lo dice.
    - **Restaurar** trae a `data/files/` los que no están en el servidor, del primer Drive que los tenga, cada uno comprobado por su nombre y solo si al disco le queda su lugar mínimo; uno que no está no frena la
      restauración. La **prueba de restauración** compara la lista de la carpeta con lo que la base nombra, sin bajarlos. Si faltan subir, no los mira y lo dice.
    - **El cálculo** (`estimateSpace`, la misma función pura en la pantalla y en sus pruebas): la última copia buena × las que se guardan, más los archivos una vez; a un año,
      con lo que crecieron las copias hechas (con menos de 14 días de historia, lo dice y no supone crecimiento).
18. **La base, entera en cada copia.** Se midió una copia incremental contra la última completa, por páginas de la base, con datos inventados en el esquema real:
    | Base | Completa (gzip) | Incremental a las 2 h | a los 7 días | a los 30 días |
    |---|---|---|---|---|
    | 20.000 productos, 15.000 ventas (52 MB) | 14,1 MB | 1,7 MB | 2,5 MB | 4,1 MB |
    | 50.000 productos, 54.000 ventas (179 MB) | 48,9 MB | 5,5 MB | 6,5 MB | 8,7 MB |

    Ahorra unos 190 MB el primer año, y unos 650 MB con la base grande, de 15 GB de una cuenta gratis: por eso **lo recomendado, y lo inicial, es todas completas**. A cambio,
    restaurar depende de dos archivos sanos. El responsable decidió que se pueda elegir.
    - **Qué es** (`pageDelta`): las páginas de 4096 bytes de la toma que no están en la última completa, y de dónde sale cada una; comprimido. Siempre contra una completa, nunca contra
      otra incremental: para restaurar hacen falta dos archivos, no una cadena. Se llama `<nombre>.inc.gz`, con su `.json` de formato 2 que nombra a su completa y la suma de control de
      la toma; `appProperties` lleva `base` y `baseSha256`, y `backup_run.base_name` su nombre. Si se vuelve a una versión anterior de la aplicación, no las sabe restaurar ni probar, y su retención puede sacar la completa que necesitan: antes de volver, «Hacer una copia ahora» deja una completa (`deploy/oracle/README.md`, «Volver atrás»).
    - **Cuándo** (`baseFor`): solo una frecuente o una diaria, con una completa de menos de N días que esté igual a como se mandó en todos los Drive a los que va (se pregunta a cada uno)
      y en el servidor (`data/backup-base/`, una sola, solo con las incrementales elegidas; si no se puede guardar, la copia es buena igual, se avisa y la que sigue es completa). Un Drive que no contesta al preguntarle se pierde esa copia y los otros la reciben. Si no, es completa; también si ocupa más de la mitad.
    - **Antes de subirla** se arma con su completa y se compara la suma de control con la de la toma: si no da igual, no sale y va una completa.
    - **Si su completa falta, está en la papelera o cambió** en un Drive (se mira después de cada copia, `checkFulls`, y antes de hacer otra): las que la necesitan dejan de contar como
      guardadas ahí, con una anomalía, y la que sigue es completa y dice por qué. Sus archivos van a la papelera de Drive ahí mismo, así no quedan para siempre con las fotos que necesitan: durante 30 días se pueden traer de vuelta junto con su completa.
    - **Retención** (`trimCopies`): una completa que sobra se queda mientras la necesite una incremental que se queda, mirando también lo que dice la lista de Drive.
    - **Restaurar, probar, bajar y recuperar** pasan por `wholeCopy`: baja las dos, comprueba cada una (en `data/backup-whole/`, que se vacía al arrancar y antes de cada una; la terminal, en la suya, que el arranque no toca si está trabajando) y entrega una `.db.gz` completa con su `.json`. De ahí en más nadie distingue una de
      otra, y se nombran siempre `.db.gz`. Solo se listan las que tienen su completa al lado.
    - **El cálculo:** las completas del ciclo, una más que las últimas todavía necesitan, y el resto con el promedio de las incrementales hechas; antes de la primera, 15 % de una completa, y lo dice.
    - **Lo prueba** el mismo paseo al azar de los archivos (`filesWalk`): con cualquier orden de fallas, cambios de una forma a la otra y completas borradas a mano, lo que se ofrece se arma igual.
19. **Privacidad (RF-US-13):** la página dice que las copias de la base se guardan en Google Drive, cuánto tiempo y que
    un dato suprimido puede quedar en ellas hasta que venzan (texto en CU-20).
    Una foto de un documento que iba en una copia anual queda en Drive lo mismo que esa copia, hasta 10 años: la pantalla avisa, al lado de su interruptor,
    que puede tener datos de personas. Cambiarlo es una tarea de construcción.
20. **Recuperar desde la pantalla** (RF-CF-33; permiso exclusivo `backups.restore`, con huella en cada paso y una palabra escrita para el último):
    - **Preparar** usa lo mismo que la terminal (`prepareRestore`: suma de control, `integrity_check`, claves foráneas, migraciones, espacio libre, cuentas sacadas, archivos) y deja
      la base en `data/.recover/ready.db`. Qué se pierde sale de comparar las dos bases por id.
    - **El último paso pide una huella propia** (`ownConfirmation`): la de hace un momento, para preparar o para cualquier otro cambio, no sirve, ni una puesta después pero para otra cosa: cada pedido lleva un paso propio (ADR-0047 §8) y solo vale la huella dada para ese; una vez y solo para esa copia.
    - **Lo que pasa mientras tanto:** al confirmar se dejan de aceptar cambios, también los GET que escriben (`/api/offline/key`, las vueltas de Google); se espera a los que ya habían
      entrado (hasta 15 s) y se vuelve a contar qué se pierde. Si cambió, no se recupera: se muestra de nuevo. La copia a Google Drive tiene 60 s en total; si no llega, sigue.
    - **Poner en lugar:** el proceso no puede cambiar la base que tiene abierta. Al confirmar se rechazan los cambios (`maintenance`, 503 `recovering`), se hace una copia frecuente
      (nunca a mano: sacaría una de las pocas que se guardan de ese tipo), se pasa lo que es de este servidor (`carryOver`: los Drive conectados, el cliente de Gmail, las llaves de
      lo cobrado sin internet; un Google Drive de alguien que la copia no conoce se avisa antes y se desconecta después), se deja la orden `data/.recover/order.json` y el proceso **termina con error 75**. El servicio lo vuelve a arrancar (`Restart=on-failure` en
      `deploy/app.container`): no hace falta ningún permiso nuevo para el contenedor.
    - **Al arrancar, antes de abrir la base** (`databaseOrder`): la de ahora pasa a `<base>.before-<fecha>` con sus `-wal` y `-shm`, como en §12, y la preparada toma su nombre.
      Cada paso es un renombre en el mismo disco y la orden dice en qué está, así un corte en cualquiera sigue bien: se probó matando el proceso antes de cada uno.
    - **Si no arranca** o tarda más de 2 minutos, el proceso termina y el arranque siguiente vuelve solo a la de antes: queda en las operaciones, con una anomalía.
    - **Volver atrás** es recuperar una `<base>.before-…`: se toma como una copia (sin sesiones ni llaves) y sigue el mismo camino. Ninguna se borra sola, como en §12: la
      pantalla dice cuánto ocupan y el SuperAdministrador las borra, con huella; con la base se van los archivos que solo ella guardaba.
    - **Los archivos de una base de antes no los borra nadie** (`keptByBefore`, en `deleteFile`, la única forma de borrar uno): ni el arranque, ni la limpieza del día, ni quien
      cambia una foto, mientras esa base esté, venga de la pantalla o de la terminal; tampoco los de la que se está preparando. Si una no se puede leer, no se borra ninguno. Por eso la
      foto de un documento ya confirmado puede quedar en el servidor hasta que se borre la base de antes que la nombra.
    - **Auditoría:** la base que se va guarda quién lo pidió; la recuperada suma «Recuperó una copia de seguridad» al arrancar. El aviso es el de §11.9.
    - **Las ventas sin internet** no se pierden ni se repiten: las llaves dadas después de la copia pasan, y una entrada que vuelve a llegar se registra una vez. Lo que ya había
      entrado después de la copia se pierde con ella, y está en los números. Quien se dio de alta después de la copia no existe en ella: lo suyo sin mandar va a revisar.
    - **Si coincide con un despliegue:** la orden la cumple la versión que arranque; si esa versión falla, `switch.sh` vuelve a la base de antes del despliegue.

## Justificación
- **Seguridad y resguardo (1):** copias consistentes, comprobadas y probadas fuera de Oracle, varias por día, con
  RPO y RTO declarados; 3-2-1 con un resguardo que la aplicación no puede borrar; `drive.file` limita un token robado
  a su ambiente; solo la cuenta de `OWNER_EMAIL`; todo cambio con permiso exclusivo, confirmación, aviso y auditoría;
  límites que no dejan quedarse sin copias; restaurar, solo el SuperAdministrador o por SSH.
- **Batería y datos (2):** nada pasa por los dispositivos.
- **Velocidad (3):** segundos por copia; ninguna pantalla espera a Google.
- **Agentes (4):** un módulo con una frontera angosta; un archivo por copia; sin SDK de Google ni librerías nuevas.
- **Disco, memoria, CPU (5–7):** decenas de MB por copia; compresión y subida por partes, sin cargar la base en
  memoria; sin copias en el disco del servidor.
- **KISS y costo:** solo la base; alcanza con el espacio de una cuenta de Google; sin proveedor genérico hasta tener dos.

## Lo que se pierde
- **Al restaurar en una máquina nueva faltan las fotos, las planillas y las capturas:** se vuelven a sacar o a pedir.
  Las lecturas de documentos que esperaban confirmación se pierden.
- **Sin cifrado (riesgo aceptado):** quien entra a la cuenta de Google ve todos los datos del negocio (clientes con
  deuda y CUIT, ventas, costos). Mitigaciones: verificación en dos pasos, la carpeta sin compartir, aviso en
  Privacidad.
- **Quien entra al servidor puede borrar las copias de Drive:** queda el resguardo a mano, si el responsable lo hizo.
- **Sin copias locales:** toda restauración baja la copia de Drive (segundos a minutos); si Drive no está, no hay
  copia que restaurar más allá de las de `switch.sh`.
- **Sin registro de supresiones:** un dato suprimido sigue en las copias hasta que vencen (hasta 10 años en las
  anuales), y después de restaurar hay que volver a borrar a mano a quienes lo pidieron después de la fecha de la
  copia; si se olvida, sus datos vuelven a la base.
- **La copia no lleva las tablas técnicas:** después de restaurar, todos vuelven a entrar y vuelven a registrar el
  celular, las métricas y los avisos empiezan vacíos y `backup_run` se rearma desde Drive.
- Un paso a mano en Drive por ambiente (mover la carpeta) y otro por mes (el resguardo); un proyecto de Google Cloud
  por ambiente.
- Un temporizador dentro del servidor (§6); si el servidor está caído a la hora, la tarea se hace al volver.
- **Las copias corren mientras se puede estar vendiendo** (excepción a RNF-16, §6): unos segundos de lectura de la
  base, sin frenar las ventas.
- **Una toma y una compactación de la base cada N horas aunque no haya cambios** (segundos), para saber si los
  hubo; y una lista de tablas (negocio o técnica) que mantener, que un chequeo exige.
- Depender de Google para las copias fuera del servidor: si corta el acceso, no hay copias nuevas fuera del servidor y
  abre una anomalía.
- **Las anomalías y los avisos se ven recién cuando alguien con el permiso abre la aplicación:** una copia rota o
  una sesión robada pueden pasar uno o dos días sin que nadie se entere (por ejemplo, un fin de semana). Una anomalía
  queda hasta que se revisa; un aviso informativo, en cambio, desaparece a los `noticeDays` días aunque nadie lo
  haya visto.
- **Quién hizo qué con las copias depende de la ampliación de auditoría** ([ADR-0050](0050-auditoria.md)): hasta que
  esté construida, `backup_run` muestra cada operación y su resultado, pero no quién la pidió; al llegar, las rutas de
  §11.9 suman su línea `audit(...)`. Una restauración por SSH no queda en la auditoría: solo su aviso.
- La copia se restaura entera: no hay restauración de un solo dato.

## Se revisa si
- **Versión futura con cifrado:** la copia se cifra en el servidor con una llave al azar, guardada envuelta con la
  passkey del responsable (WebAuthn PRF); dos passkeys y un código de recuperación impreso, guardado fuera del local.
  Las passkeys están atadas al dominio (RP ID, ADR-0031): cambiar de dominio obliga a volver a envolver la llave antes
  de dar de baja el viejo. Los `.json` se cifran igual.
- **Idea a futuro, sin planificar: notificaciones del navegador (Web Push)** a los dispositivos de quienes tienen el
  permiso, para que un aviso llegue sin abrir la aplicación. Necesita su propia llave (VAPID) y que cada persona lo
  acepte en su dispositivo.
- **Segundo destino con bloqueo de objetos** (Backblaze B2 o Cloudflare R2): si el resguardo a mano no se hace, o
  pasa a producción con ventas reales; recién ahí se arma la interfaz común a los dos proveedores.
- La prueba con un cliente real (§13) no se comporta como se describe.
- La copia comprimida pasa de 500 MB o tarda más de 5 minutos, o una copia en el horario frena las ventas
  (`time.server` sube en los minutos de la copia).
- Google pone `drive.file` como sensible o restringido.
- El contador del responsable indica otros plazos de conservación.

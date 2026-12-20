# ADR-0048 — Copias de seguridad fuera del servidor, en Google Drive

- **Estado:** Propuesto
- **Fecha:** 2026-12-20
- **Requerimientos relacionados:** RF-CF-03, RF-CF-04, RF-CF-05 a RF-CF-15, RF-CF-16, RF-CF-17, CU-20, RF-US-13,
  RF-US-29, RF-US-30, [permisos.md](../requerimientos/permisos.md); RNF-01, RNF-16, RNF-18, RNF-24, RNF-27,
  RNF-28; ADR-0021, ADR-0024, ADR-0026, ADR-0031, ADR-0032, ADR-0037, ADR-0043, ADR-0047, ADR-0049

## Contexto
- Hoy todo vive en el disco de la VPS (RNF-01): si se pierden la máquina, su disco o la cuenta de Oracle, se
  pierden la base y los archivos. Las copias de `switch.sh` (ADR-0032 §5) nunca salen de la máquina y no son
  respaldos.
- El responsable tiene una cuenta de Google con varios TB libres en Drive y con la verificación en dos pasos
  activada. La quiere usar como destino de las copias, configurado desde Administración. Hoy el destino es solo
  Google Drive; más adelante puede haber otros proveedores.
- **El mismo Drive lo usan varios proyectos del responsable**, cada uno con su ambiente de pruebas y de producción.
  Las copias no se pueden mezclar entre aplicaciones ni entre ambientes.
- Para el MVP las copias **no se cifran** (decisión del responsable): el cifrado queda para una versión futura
  («Se revisa si»).
- Todo número que afecta a la aplicación, también los horarios y las frecuencias, se configura en Administración,
  dentro de límites (RF-CF-03, RF-CF-17). Los secretos de la aplicación se cargan desde Administración (RF-CF-16,
  ADR-0049).
- Reglas que rigen: los temporizadores, solo justificados (RNF-28); el mantenimiento, fuera de la ventana de
  servicio (RNF-16); `OWNER_EMAIL` es el ancla del SuperAdministrador, solo por SSH y nunca se muestra en ninguna
  pantalla (ADR-0047 §9); el cliente OAuth de Google es uno por ambiente, publicado («In production») y hecho a
  mano (ADR-0031 §1, RNF-18); los avisos al teléfono del responsable salen por `data/notices/`
  ([deploy/README.md](../../deploy/README.md#avisos-al-teléfono-del-dueño)).

### Cuánto ocupa (estimación con los tamaños del código)
Tamaños de `src/frontend/lib/image/imageSizes.ts` (WebP, ADR-0026 §1) y los supuestos de RNF-10 y RNF-27. Ferretería
realista: de 3.000 a 10.000 productos con foto, 200 clientes con logo, 20 proveedores con lista, 10 fotos de
documentos por día.

| Qué | Tamaño de cada uno | Cuántos hay en el servidor | Total |
|---|---|---|---|
| Foto de producto, grande (800 px, 0,75) + miniatura (160 px, 0,70) | 40–70 KB + 3–6 KB ≈ 60 KB | 3.000–10.000 | **180–600 MB** |
| Logo de cliente (320 px, 0,75) | 10–20 KB | ~200 | ~3 MB |
| Foto de documento (1600 px, 0,80) | 150–300 KB | Solo las que esperan confirmación: ~10, como mucho 70 (se borran a los 7 días, ADR-0026 §2) | 3–21 MB |
| Planilla de proveedor (las muestras: 90–360 KB) | ~200 KB | La última de cada uno, 20, y las pendientes | ~4–10 MB |
| Captura de Sugerencias (hasta 1366 px, 0,70) | 50–120 KB | Mientras exista el reporte; ~250 por año | ~25 MB por año |
| Base SQLite | — | Crece ≤ 10 MB por mes (`db.growthPerMonth`, RNF-27) | ~50–150 MB el primer año; comprimida, 3 a 5 veces menos (~15–40 MB) |

- Una copia entera (base comprimida más todos los archivos) pesa **200–650 MB**, casi todo fotos de productos, que
  WebP ya comprime y `gzip` no achica. Con la retención inicial (26 copias guardadas) serían **5–17 GB** en Drive y
  subir 200–650 MB cada noche, aunque solo cambien unos pocos MB por día.
- Lo que cambia por día es chico: la base y unas pocas fotos nuevas (unas 20 fotos de productos ≈ 1 MB, 10 de
  documentos ≈ 2,5 MB).

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Destino | Otro disco en la misma VPS | Sin servicios nuevos; rápido | Se pierde junto con la máquina o la cuenta de Oracle: no cumple RNF-01 |
| | Otra VPS (otra cuenta u otro proveedor) | Control total | Otra máquina que mantener, asegurar y pagar; el trabajo de una persona |
| | Almacenamiento de objetos compatible con S3 (Backblaze B2, Cloudflare R2) | API estándar; llaves por carpeta (*bucket*); bloqueo de objetos contra borrado | Cuenta, tarjeta y costo nuevos; el responsable ya tiene el espacio en Drive |
| | Google Drive con alcance completo `drive` | Ve todas las carpetas: la aplicación arma sola el árbol | Alcance **restringido**: verificación anual de Google con auditoría de seguridad; un token robado lee y borra **todo** el Drive, también lo de otros proyectos |
| | **Google Drive con `drive.file`** | Alcance **no sensible**, sin verificación larga; cada aplicación ve solo lo que creó; espacio ya pago | El árbol de carpetas compartidas lo arma el responsable a mano; un proveedor que no es de almacenamiento de servidores |
| Archivos (fotos, planillas, capturas) | **Una vez cada uno, por su hash, en `archivos/`; cada copia lleva la base y la lista de hashes** | Cada noche sube la base comprimida (~15–40 MB) y solo los archivos nuevos (pocos MB); Drive guarda cada foto una sola vez (~0,2–0,6 GB más ~1 GB de bases); toda copia está completa | Más código: conciliar la carpeta, borrar lo que ninguna copia usa; la primera copia sube miles de archivos (horas); restaurar baja miles de archivos (lo hace el script, §10) |
| | Todo en un `.tar.gz` por copia | Lo más simple; se restaura con un archivo | Sube 200–650 MB por noche para unos MB de cambios; 5–17 GB en Drive |
| | Archivos en otra copia menos frecuente (por ejemplo, semanal) | Sube menos | Una restauración junta la base de un día con los archivos de días antes: faltan las fotos de esa semana, también las de documentos sin confirmar |
| | Sin las fotos de productos ni los logos | Copias chicas | Al restaurar, 3.000–10.000 productos sin foto: sacarlas de nuevo es justo el trabajo a mano que se evita (Constitución 6) |
| Cómo llega la aplicación a su carpeta | **La aplicación crea la carpeta de su ambiente y el responsable la mueve una vez a su lugar** | Comportamiento documentado de `drive.file` (lo que la aplicación crea es suyo); sin scripts de Google en el navegador | Un paso a mano en Drive |
| | El responsable la elige con el selector de Google (*Google Picker*) | Sin mover nada | Google no documenta que elegir una carpeta con `drive.file` deje crear archivos adentro (abajo, «Verificación»); pide cargar scripts de `apis.google.com` y `accounts.google.com` en el navegador, abrir la CSP y una clave de API más |
| Quién dispara la copia a su hora | **Un solo temporizador dentro del servidor, hasta la próxima copia** | La hora y la frecuencia viven en la aplicación (Administración); nada que instalar en la máquina; un solo `setTimeout` dormido no usa CPU | Un temporizador (RNF-28; justificado en §6) |
| | Un temporizador de systemd fijo (de noche) | Fuera del proceso | La hora quedaría en un archivo de la máquina: Administración no podría cambiarla sin que el contenedor escriba unidades de systemd del servidor (un hueco) |
| | Un latido de systemd cada 15 minutos que pregunta si toca una copia | La hora vive en la aplicación | 96 arranques por día de `podman exec` para casi siempre no hacer nada; un temporizador más, en la máquina; hasta 15 minutos de atraso |
| | En el primer pedido del día (ADR-0037) | Sin reloj | Corre a las 9, en la ventana de servicio; no sirve para una frecuencia de horas |
| Una o varias carpetas por tipo | **Las copias sueltas en la carpeta del ambiente; el tipo en el nombre** | La retención es una lista y un filtro por nombre; quien mira ve todo ordenado por fecha | Una carpeta con unas 30 copias |
| | Subcarpetas `diarias/`, `semanales/`, `mensuales/` | Separadas a la vista | Pasar una copia de diaria a semanal es mover entre carpetas; tres carpetas que crear, verificar y marcar |

**Verificación del comportamiento de Google (2026-12-19, documentación oficial y foros; sin un cliente real):**
- `drive.file` es **no sensible** y permite «crear archivos nuevos de Drive, o modificar los que el usuario abre con
  la aplicación o le comparte con Google Picker» (*Choose Google Drive API scopes*,
  `developers.google.com/workspace/drive/api/guides/api-specific-auth`). Lo que la aplicación crea es suyo; no ve
  nada más.
- Un cliente en modo «Testing» da tokens de refresco que vencen a los 7 días; publicado («In production») con
  alcances no sensibles no pasa por la revisión de Google (ADR-0031 §1 ya lo aplica al ingreso).
- **Elegir una carpeta con Picker y `drive.file`:** la documentación de Picker
  (`developers.google.com/workspace/drive/picker/guides/overview` y `.../sample`) no dice qué acceso da una carpeta
  elegida; los foros se contradicen. **No está confirmado**, por eso no es la decisión.
- **Si el límite de `drive.file` es por cliente OAuth o por proyecto de Google Cloud:** la documentación no lo dice;
  un foro reporta que otro *client ID* no ve lo creado. Por eso la capa 1 pide **un proyecto de Google Cloud por
  aplicación y ambiente**, que aísla en los dos casos.
- La primera tarea del plan lo prueba con un cliente real (§12) antes de construir lo demás.

## Decisión
1. **Destino: el Google Drive del responsable, con `drive.file`.** La aplicación trabaja siempre con sus archivos
   en el servidor; Drive es solo una copia, nunca donde viven los datos: ninguna pantalla depende de Google. El
   código de Drive vive en su propio módulo, `src/backend/backup/drive/` (token de acceso, carpetas, marca, subir,
   listar, bajar, borrar), con una frontera angosta: el resto de `src/backend/backup/` llama a `upload`, `list`,
   `download`, `remove` y `checkMarker`. **No hay una interfaz genérica de «proveedor»** hasta que exista un
   segundo proveedor (Constitución 12.4); candidatos: Backblaze B2 o Cloudflare R2.

2. **Aislamiento en cuatro capas, de la más fuerte a la más débil:**
   1. **Capa 1 — la hace cumplir Google:** un **proyecto de Google Cloud por aplicación y ambiente**, con su cliente
      OAuth (el mismo del ingreso de ese ambiente, ADR-0031 §1). Con `drive.file`, cada uno ve solo lo que creó:
      producción no puede leer ni escribir lo de pruebas, ni lo de otro proyecto, ni por error.
   2. **Capa 2 — el árbol:** una raíz común y una carpeta por aplicación, hechas por el responsable a mano; dentro,
      una carpeta por ambiente, creada por la aplicación (§3), con sus copias y su carpeta `archivos/`:
      ```
      Mi unidad/
      └── copias-de-seguridad/                      el responsable, una vez
          ├── ferrebress/                           el responsable, una vez por aplicación
          │   ├── produccion/                       la crea el servidor de producción; el responsable la mueve acá
          │   │   ├── marca-ferrebress-produccion.json
          │   │   ├── ferrebress-produccion-2026-12-20T0600Z-diaria.tar.gz
          │   │   ├── ferrebress-produccion-2026-12-21T0600Z-semanal.tar.gz
          │   │   ├── ferrebress-produccion-2027-01-01T0600Z-mensual.tar.gz
          │   │   ├── ferrebress-produccion-2026-12-21T1432Z-manual.tar.gz
          │   │   └── archivos/                     la crea la aplicación, adentro de su carpeta
          │   │       ├── ferrebress-produccion-<hash>.webp
          │   │       └── ferrebress-produccion-<hash>.xlsx
          │   └── pruebas/                          la crea el servidor de pruebas
          │       ├── marca-ferrebress-pruebas.json
          │       ├── ferrebress-pruebas-2026-12-20T0600Z-diaria.tar.gz
          │       └── archivos/
          └── otro-proyecto/
              └── produccion/
                  └── ...
      ```
      Los nombres son estables y para máquinas: minúsculas, sin acentos, en kebab-case. La aplicación es el
      `APP_NAME` de `deploy/app.conf`; el ambiente, `produccion` o `pruebas`. Los dos llegan al contenedor por
      `env` (`BACKUP_APP`, que completa el instalador, y `BACKUP_ENVIRONMENT`, que pasa el instalador con
      `--ambiente`); sin ellos, Administración dice que las copias no están configuradas en el servidor. La
      aplicación encuentra sus carpetas por su id, no por su nombre; el responsable no las renombra.
   3. **Capa 3 — la marca:** al crear su carpeta, la aplicación escribe adentro `marca-<app>-<ambiente>.json` con
      `{ "app", "environment", "installId", "createdAt", "format": 1 }`. `installId` es un UUID v7 que la
      aplicación crea la primera vez y guarda en la base. **Antes de cada copia** lee la marca; si falta o no
      coincide la aplicación o el ambiente, no sube nada, registra el error y avisa (§9). Un `installId` distinto
      con la misma aplicación y ambiente (una restauración en otra máquina) se acepta y se registra.
   4. **Capa 4 — el nombre del archivo:** las copias, `<app>-<ambiente>-<AAAA-MM-DD>T<HHMM>Z-<tipo>.tar.gz`, con la
      hora UTC del comienzo y el tipo (`frecuente`, `diaria`, `semanal`, `mensual` o `manual`); los archivos,
      `<app>-<ambiente>-<nombre en el servidor>` (el nombre en el servidor ya es el hash de su contenido, ADR-0026
      §6). Uno que termina en otro lado sigue diciendo de dónde es, y el script de restauración lo comprueba.
   - **Las copias, sueltas en la carpeta del ambiente:** el tipo va en el nombre. La retención es una sola lista
     filtrada por nombre, y quien mira ve todas las copias ordenadas por fecha en un solo lugar. `archivos/` es la
     única subcarpeta: guarda los archivos, no copias.

3. **Conectar Google Drive** (Administración, permiso exclusivo «Copias de seguridad», `backups.manage`, que pide
   confirmar justo antes, ADR-0047 §8):
   1. «Conectar Google Drive» lleva al consentimiento de Google con el cliente del ingreso, los alcances `openid`,
      `email` y `drive.file`, `access_type=offline` y `prompt=consent` (para que Google devuelva el token de
      refresco). El estado de la ida queda atado a la sesión, sirve una vez y vence en pocos minutos, como la
      confirmación con Google (ADR-0047 §8).
   2. A la vuelta, el **servidor** canjea el código por los tokens directo con Google: **nadie ve ni escribe el token
      de refresco**. Solo acepta si el correo verificado del token de identidad es `OWNER_EMAIL`; con cualquier
      otra cuenta, revoca el token recibido, no guarda nada y vuelve con `?drive=otherAccount` («Esa cuenta de
      Google no es la del responsable. Entrá con la cuenta del responsable.», sin decir cuál es). Así, una sesión
      robada no puede mandar las copias a otro Drive. Sin `OWNER_EMAIL` válido, no se puede conectar.
   3. El token de refresco es un secreto de la aplicación (ADR-0049): se guarda en `data/secrets/drive-token` (600,
      fuera de la base) y **nunca entra en una copia**.
   4. Si la aplicación no tiene carpeta, la crea en la raíz de Mi unidad como `<ambiente>` con la descripción
      «Copias de `<app>` `<ambiente>`: moverla a copias-de-seguridad/`<app>`/», escribe la marca, crea
      `archivos/` adentro y guarda los ids en la base. Administración muestra «Mové la carpeta `<ambiente>` a
      copias-de-seguridad/`<app>`/ en tu Drive», con un enlace que abre la carpeta en Drive, hasta que la primera
      copia sale bien. Mover la carpeta no le quita el acceso a la aplicación: el acceso de `drive.file` es por
      archivo, no por lugar.
   5. Si ya hay una carpeta guardada y la aplicación la ve con su marca correcta, la usa (reconectar no crea otra).
   6. Aviso al teléfono: «`<app>` `<ambiente>`: se conectó Google Drive».
   - **Desconectar** (mismo permiso, con confirmación): revoca el token en Google, borra `data/secrets/drive-token`
     y deja de hacer copias; las que están en Drive quedan. Avisa al teléfono: «se desconectó Google Drive». Si
     Google responde `invalid_grant` (el responsable sacó el acceso desde su cuenta), la aplicación hace lo mismo y
     avisa.

4. **Qué lleva una copia:**
   - **El archivo de la copia** (`.tar.gz`): la base, con una copia consistente sin parar (`VACUUM INTO`, como
     `switch.sh`) y `PRAGMA integrity_check` antes de empaquetar, y `manifiesto.json`: `{ "format": 1, "app",
     "environment", "installId", "createdAt", "files": [{ "name", "bytes", "md5" }] }`, con cada archivo de
     `data/files/` que entra. Las métricas (ADR-0024) son una tabla de la base y viajan con ella.
   - **Los archivos, en `archivos/`, una vez cada uno:** las fotos de documentos (facturas, remitos, comprobantes,
     hojas del cuaderno), las planillas de proveedores procesadas y pendientes, las capturas de Sugerencias, las
     fotos de productos y los logos de clientes. Como su nombre en el servidor es el hash de su contenido y nunca
     cambia, un archivo que ya está en `archivos/` no se vuelve a subir.
   - **Qué no lleva**, con su motivo:
     | Qué | Por qué |
     |---|---|
     | Fotos de ejemplo de la prueba de IA (`files/ai-examples/`) | Nunca salen del servidor, salvo hacia los proveedores de IA que se prueban |
     | Secretos (`data/secrets/`, `env`, `ntfy-topic`) y configuración del servidor | Los rearma la instalación; los de la aplicación se cargan de nuevo desde Administración (ADR-0049) |
     | Avisos sin mandar (`data/notices/`) | Son de un momento |
     | Código y parsers | Ya están en GitHub |
     | Reportes | Se calculan desde la base (ADR-0039) |
     | Registros del servidor | No hacen falta para seguir trabajando |
     | Las copias de `switch.sh` (`~/backups/`) y los archivos temporales | Son copias de la misma base |
   - El `.tar.gz` se arma en `data/backup-tmp/` con el `tar` de la imagen (sin librería nueva), se verifica
     (`tar -tzf`), se sube y se borra. Si después de armarlo quedaría en el disco menos espacio libre que el mínimo
     de Administración (§8), no se arma y se avisa.
   - Las fotos de documentos se borran del servidor al procesarlas (ADR-0026 §2), pero las que estén en el disco al
     hacer una copia quedan en `archivos/` mientras alguna copia guardada las nombre. **Cambia ADR-0026 §2 («No van
     a los respaldos») al aprobarse este ADR.** `data-copy.sh` no cambia: en una mudanza siguen quedando afuera.

5. **Pasos de cada copia** (una sola a la vez: un `INSERT` condicional en `backup_run`, como `daily_run` en
   ADR-0037; la segunda responde «Ya se está haciendo una copia»):
   1. Lee la marca (capa 3).
   2. **Concilia `archivos/`:** lista la carpeta en Drive (páginas de 1000; unas 20 para 20.000 archivos) y pone al
      día la tabla `backup_blob(name, drive_id, md5, last_used_at)`: lo que está en Drive y no en la tabla se suma;
      lo que la tabla tiene y Drive no, se saca (se vuelve a subir). Drive manda: así una base restaurada no confía
      en una tabla vieja.
   3. Sube los archivos de `data/files/` que no están en `archivos/`, uno por uno, comprobando el `md5Checksum` que
      devuelve Drive. La primera copia sube todos (miles; puede tardar horas): si se corta, la siguiente sigue
      desde donde quedó, porque lo subido queda.
   4. Arma, verifica y sube el `.tar.gz` con la base y el manifiesto, comprobando su `md5Checksum`. Recién ahí la
      copia es buena: todo lo que nombra está en Drive.
   5. Marca `last_used_at` = inicio de esta copia en cada archivo del manifiesto.
   6. Retención (§7) y limpieza: borra de `archivos/` lo que tiene `last_used_at` anterior al inicio de la copia
      más vieja que se guarda, porque ninguna copia guardada lo nombra.
   - Subida reanudable de la API de Drive v3 con `fetch`, sin el SDK de Google; token de acceso pedido con el de
     refresco y guardado solo en memoria. Se reintenta tres veces con espera creciente ante errores de red o 5xx;
     una copia que falla no se repite hasta la siguiente que toca. Si falla, no borra nada.

6. **Cuándo:** la **hora de la primera copia del día** y **cada cuántas horas** se hace una se configuran en
   Administración (§8; iniciales: 03:00 de Argentina, cada 24 horas). Una copia chica (la base y los archivos
   nuevos) permite hacer varias por día si se quiere perder menos.
   - **Un solo temporizador dentro del servidor:** un `setTimeout` hasta la próxima copia, que se vuelve a armar al
     arrancar el servidor, al terminar cada copia y al cambiar la hora o la frecuencia. Al arrancar, si la copia que
     tocaba no se hizo (el servidor estaba caído o desplegando), la hace enseguida.
   - **Justificación (RNF-28):** la copia depende del paso del tiempo hasta una hora que elige el responsable en
     Administración, y a esa hora (de noche) no ocurre ningún evento: nadie usa el sistema. El evento más cercano,
     el primer pedido del día (ADR-0037), cae dentro de la ventana de servicio y no sirve para una frecuencia de
     horas. Un temporizador de systemd no puede seguir un valor de Administración sin que el contenedor escriba
     unidades de systemd de la máquina, y un latido cada 15 minutos es un temporizador peor (96 arranques por día
     para casi siempre no hacer nada). Es un único temporizador que duerme hasta la hora, nunca uno que pregunta
     cada tanto.
   - **«Hacer una copia ahora»** corre lo mismo, después de responder (tipo `manual`).
   - Con dos instancias (producción, ADR-0021), las dos arman el temporizador y el `INSERT` condicional deja que
     la haga una sola.

7. **Retención** (al terminar cada copia buena, nunca si falló):
   - El tipo de una copia programada: `mensual` si todavía no hay una mensual buena de ese mes; si no, `semanal`
     si no hay una de esa semana (lunes a domingo, hora de Argentina); si no, `diaria` si no hay una de ese día; si
     no, `frecuente`. Así, si falla la del día 1, la mensual es la siguiente que salga bien.
   - Se guardan las últimas N de cada tipo (§8); la aplicación borra las más viejas de cada tipo. Solo borra
     archivos de su carpeta, creados por ella, con el nombre de su aplicación y ambiente. Borra para siempre
     (`files.delete`), sin pasar por la papelera, que ocupa espacio 30 días.
   - **Pruebas también hace copias**, con retención corta: así se prueba de verdad el camino que va a usar
     producción, sin juntar meses de datos inventados.

8. **Ajustes en Administración** (RF-CF-04), con el permiso exclusivo `backups.manage`, confirmación y aviso al
   teléfono en cada cambio (RF-CF-17). Los límites viven en el código: Administración no puede salir de ellos.
   Cada servidor tiene su base, así que pruebas y producción tienen cada uno los suyos; el inicial depende de
   `BACKUP_ENVIRONMENT`.
   | Ajuste | Inicial producción | Inicial pruebas | Mínimo | Máximo |
   |---|---|---|---|---|
   | Hora de la primera copia del día (hora de Argentina) | 03:00 | 03:30 | 00:00 | 23:59 |
   | Cada cuántas horas se hace una copia | 24 | 24 | 1 | 168 |
   | Copias frecuentes que se guardan | 0 | 0 | 0 | 48 |
   | Copias diarias que se guardan | 7 | 3 | 1 | 60 |
   | Copias semanales que se guardan | 4 | 1 | 0 | 52 |
   | Copias mensuales que se guardan | 12 | 0 | 0 | 120 |
   | Copias hechas a mano que se guardan | 3 | 1 | 0 | 20 |
   | Espacio libre mínimo en el servidor para armar una copia | 10 % | 10 % | 5 % | 50 % |
   | Aviso si una copia pesa más de | 500 MB | 500 MB | 10 MB | 10.000 MB |
   | Aviso si la última copia buena tiene más de | 48 horas | 48 horas | 2 horas | 336 horas |
   - Las diarias no bajan de 1 y la limpieza nunca borra lo que nombra la última copia buena: una sesión robada con
     el permiso no puede dejar sin copias.

9. **Estado y avisos:**
   - `backup_run` guarda cada intento: inicio, fin, tipo, si salió bien, el código del error (sin datos), el nombre
     y el tamaño de la copia, y cuántos archivos subió. Se guardan los últimos 100.
   - Administración muestra: «Conectado a la cuenta de Google del responsable» (sin el correo, ADR-0047 §9), la
     última copia (fecha, tamaño, si salió bien y, si no, por qué en palabras simples), cuántas copias se guardan
     por tipo, cuánto ocupan en Drive (copias y archivos), la próxima copia, «Hacer una copia ahora» y
     «Desconectar». Si la última buena pasa el umbral: «La última copia buena es de hace N horas».
   - **Avisos al teléfono del responsable** por `data/notices/` (ADR-0032 §4,
     [deploy/README.md](../../deploy/README.md#avisos-al-teléfono-del-dueño)), sin secreto nuevo ni datos del
     negocio: al conectar, al desconectar (también cuando lo hace Google), al cambiar un ajuste, cuando una copia
     falla, cuando pesa más del umbral y cuando la última buena pasa su umbral (una vez por vez que lo pasa).

10. **Restaurar: solo por SSH**, nunca desde una pantalla. Paso a paso en
    [`deploy/oracle/README.md`](../../deploy/oracle/README.md) (sección nueva «Restaurar una copia de Drive»):
    1. En una máquina nueva: instalar como siempre (con el cliente de Google del **mismo** ambiente), entrar con la
       cuenta del responsable y conectar Google Drive. Como es el mismo proyecto de Google Cloud, la aplicación ve
       otra vez su carpeta y sus archivos (capa 1); reconectar usa la carpeta guardada si la encuentra, o la elige
       por su marca.
    2. `sudo deploy/backup-restore.sh lista`: las copias buenas de Drive, con fecha y tipo.
    3. `sudo deploy/backup-restore.sh <copia>`: dentro del contenedor (`APP_RESTORE_COMMAND`, una clave nueva de
       `deploy/app.conf`; Ferrebress: `node /app/dist/backend/backupRestore.js`), baja la copia y cada archivo de su
       manifiesto a `data/restore-tmp/`, comprueba cada `md5`, el nombre (capa 4: rechaza otra aplicación u otro
       ambiente) y `PRAGMA integrity_check`. Si todo está bien, el script para el servicio, deja los datos de antes
       en `data.before-<fecha>` (como `data-copy.sh import`), pone los restaurados, conserva `data/secrets/` y
       arranca.
    - **Sin la aplicación** (por ejemplo, si se perdió el proyecto de Google Cloud): el responsable baja desde Drive
      la copia y la carpeta `archivos/` a su compu, las pasa por `scp` y corre
      `sudo deploy/backup-restore.sh desde-carpeta <carpeta>`, que hace las mismas comprobaciones.
    - Una copia de producción solo la baja el cliente de producción (capa 1): probar en pruebas una copia de
      producción exige bajarla a mano, a propósito.

11. **Un proyecto nuevo en el mismo Drive** (pasos reutilizables, en `deploy/README.md`, «Usar esta carpeta en otro
    proyecto»):
    1. En Drive, crear `copias-de-seguridad/<app>/` (la raíz ya existe).
    2. Para cada ambiente, un proyecto de Google Cloud propio con su cliente OAuth publicado y `drive.file` en
       *Data Access* (el paso A6 de `deploy/oracle/README.md`, sumando ese alcance).
    3. Copiar `src/backend/backup/` (o su equivalente), poner `APP_RESTORE_COMMAND` en `app.conf` e instalar con
       `--ambiente`.
    4. En la aplicación, conectar Google Drive y mover la carpeta del ambiente a `copias-de-seguridad/<app>/`.

12. **Primera tarea del plan: probarlo con un cliente real** en pruebas: crear la carpeta, la marca y `archivos/`,
    moverla a otra carpeta, subir, listar, bajar y borrar después de moverla; y que otro proyecto de Google Cloud
    con la misma cuenta no vea la carpeta. Medir también cuánto tarda subir 1.000 archivos chicos. Si algo no se
    comporta así, el ADR vuelve al responsable antes de seguir.

13. **Privacidad (RF-US-13):** la página dice que las copias se guardan en Google Drive (texto propuesto en
    CU-20). Cambiar el texto es una tarea de construcción.

## Justificación
- **Seguridad y resguardo (1):** copias fuera de Oracle cumplen RNF-01 sin otra máquina; cada copia está completa.
  Con `drive.file`, un token robado solo alcanza las copias de ese ambiente, no el resto del Drive ni otros
  proyectos. Solo la cuenta de `OWNER_EMAIL` se acepta, y todo cambio pide el permiso exclusivo con confirmación y
  avisa al teléfono; los límites en el código impiden dejar el sistema sin copias. El token nunca pasa por una
  persona ni entra en una copia. Restaurar solo por SSH evita que una sesión robada pise la base. Las cuatro capas
  hacen que equivocarse de carpeta no mezcle datos.
- **Batería y datos (2):** nada pasa por los dispositivos: el servidor sube directo.
- **Velocidad (3):** de noche, fuera del uso; ninguna pantalla espera a Google.
- **Agentes (4):** un módulo con una frontera de cinco funciones; sin SDK de Google ni librería de `tar`.
- **Disco, memoria, CPU (5–7):** cada noche se arma y sube solo la base comprimida (decenas de MB, no cientos) y
  los archivos nuevos; la subida es por partes, sin cargar archivos en memoria; Drive guarda cada foto una vez.
- **KISS y costo:** el espacio ya está pago; sin proveedor genérico hasta tener dos; sin Picker ni scripts de
  Google en el navegador. Guardar por hash cuesta más código que un `.tar.gz` entero, pero es lo que hace que subir
  y guardar no crezcan con cada copia.

## Lo que se pierde
- **Sin cifrado (riesgo aceptado por el responsable):** quien entre a la cuenta de Google ve todos los datos del
  negocio: clientes con su deuda y CUIT, ventas, costos y fotos de documentos. Mitigaciones: verificación en dos
  pasos en la cuenta, la carpeta sin compartir con nadie y el aviso en Privacidad.
- Un dato borrado en la aplicación (por ejemplo, un cliente que pide que lo borren) sigue en las copias mientras se
  guarden (hasta 12 meses con los valores iniciales).
- Las fotos de documentos, que hoy nunca salen del servidor salvo hacia la IA, salen a Drive.
- Una copia no es un solo archivo: se restaura con el script, o bajando la copia y `archivos/` a mano.
- La primera copia tarda horas (miles de archivos); hasta que termina, no hay copia buena.
- Depender de Google para las copias: si Google corta el acceso o cambia `drive.file`, no hay copias hasta
  arreglarlo (la aplicación sigue andando y avisa).
- Un paso a mano en Drive por ambiente (mover la carpeta) y un proyecto de Google Cloud por ambiente.
- Un temporizador dentro del servidor, justificado en §6. Si el servidor está caído a la hora de la copia, la hace
  al arrancar; si sigue caído, no hay copia ni aviso del servidor hasta que vuelva.
- La pérdida máxima es lo hecho desde la última copia buena (un día con los valores iniciales); se achica con más
  copias por día o con «Hacer una copia ahora».
- La copia se restaura entera: no hay restauración de un solo dato.

## Se revisa si
- **Versión futura con cifrado:** la copia y cada archivo se cifran en el servidor con una llave al azar, y esa llave
  se guarda envuelta con la passkey del responsable (WebAuthn PRF): sin la huella del responsable nadie la abre,
  tampoco quien entre a la cuenta de Google. Dos passkeys (por si se pierde un celular) y un código de recuperación
  impreso y guardado fuera del local. Las passkeys están atadas al dominio web (el RP ID, ADR-0031): cambiar de
  dominio obliga a volver a envolver la llave con las passkeys nuevas antes de dar de baja el dominio viejo. Con
  archivos cifrados, el nombre por hash se calcula sobre el contenido sin cifrar con una llave propia, para no
  revelar qué fotos son iguales.
- Aparece un segundo proveedor (S3 compatible: Backblaze B2 o Cloudflare R2): recién entonces se arma la interfaz
  común a los dos.
- La prueba con un cliente real (§12) no se comporta como se describe.
- La base comprimida pasa de 200 MB, o una copia tarda más de 30 minutos (sin contar la primera).
- Google pone `drive.file` como alcance sensible o restringido, o limita la cantidad de archivos por carpeta.

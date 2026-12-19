# ADR-0048 — Copias de seguridad fuera del servidor, en Google Drive

- **Estado:** Propuesto
- **Fecha:** 2026-12-19
- **Requerimientos relacionados:** RF-CF-04, RF-CF-05 a RF-CF-15, CU-20, RF-US-13, RF-US-29, RF-US-30,
  [permisos.md](../requerimientos/permisos.md); RNF-01, RNF-16, RNF-18, RNF-24, RNF-27, RNF-28; ADR-0021,
  ADR-0024, ADR-0026, ADR-0031, ADR-0032, ADR-0037, ADR-0043, ADR-0047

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
- Reglas que rigen: los temporizadores, solo justificados (RNF-28); el mantenimiento, fuera de la ventana de
  servicio (RNF-16); los secretos se cargan solo por la terminal del responsable
  ([deploy/oracle/README.md](../../deploy/oracle/README.md#por-qué-los-secretos-van-solo-por-tu-terminal));
  `OWNER_EMAIL` es el ancla del SuperAdministrador y no se muestra en ninguna pantalla (ADR-0047 §9); el cliente
  OAuth de Google es uno por ambiente, publicado («In production») y hecho a mano (ADR-0031 §1, RNF-18).

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Destino | Otro disco en la misma VPS | Sin servicios nuevos; rápido | Se pierde junto con la máquina o la cuenta de Oracle: no cumple RNF-01 |
| | Otra VPS (otra cuenta u otro proveedor) | Control total | Otra máquina que mantener, asegurar y pagar; el trabajo de una persona |
| | Almacenamiento de objetos compatible con S3 (Backblaze B2, Cloudflare R2) | API estándar; llaves por carpeta (*bucket*); bloqueo de objetos contra borrado | Cuenta, tarjeta y costo nuevos; una llave de API que se carga a mano; el responsable ya tiene el espacio en Drive |
| | Google Drive con alcance completo `drive` | Ve todas las carpetas: la aplicación arma sola el árbol | Alcance **restringido**: verificación anual de Google con auditoría de seguridad; un token robado lee y borra **todo** el Drive, también lo de otros proyectos |
| | **Google Drive con `drive.file`** | Alcance **no sensible**, sin verificación larga; cada aplicación ve solo lo que creó o lo que el responsable le dio; espacio ya pago | El árbol de carpetas compartidas lo arma el responsable a mano; un proveedor que no es de almacenamiento de servidores |
| Cómo llega la aplicación a su carpeta | **La aplicación crea la carpeta de su ambiente y el responsable la mueve una vez a su lugar** | Comportamiento documentado de `drive.file` (lo que la aplicación crea es suyo, esté donde esté); sin scripts de Google en el navegador | Un paso a mano en Drive |
| | El responsable la elige con el selector de Google (*Google Picker*) en Administración | Sin mover nada | Google no documenta que elegir una carpeta con `drive.file` deje crear archivos adentro (abajo, «Verificación»); pide cargar en el navegador `apis.google.com/js/api.js` y `accounts.google.com/gsi/client`, abrir la CSP (`script-src`, `frame-src`) y una clave de API más |
| Cuándo se hace | **Un temporizador de systemd de noche** | Fuera de la ventana de servicio (RNF-16), sin cargar la VPS compartida en horario de uso | Un temporizador (RNF-28; justificado en §5) |
| | En el primer pedido del día (ADR-0037) | Sin reloj | Corre a las 9, en la ventana de servicio: comprime y sube cientos de MB mientras se vende |
| Una o varias carpetas por tipo | **Una carpeta por ambiente, sin subcarpetas; el tipo en el nombre** | La retención es una lista y un filtro por nombre; quien mira ve todo ordenado por fecha | Una carpeta con unos 25 archivos |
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
  elegida; los foros se contradicen (uno dice que se puede escribir adentro; otro, que la carpeta se lista vacía y
  que hay que elegir también cada archivo; un tercero, que hace falta un alcance restringido). **No está
  confirmado**, por eso no es la decisión.
- **Si el límite de `drive.file` es por cliente OAuth o por proyecto de Google Cloud:** la documentación no lo dice;
  un foro reporta que otro *client ID* no ve lo creado. Por eso la capa 1 pide **un proyecto de Google Cloud por
  aplicación y ambiente**, que aísla en los dos casos.
- La primera tarea del plan lo prueba con un cliente real (§11) antes de construir lo demás.

## Decisión
1. **Destino: el Google Drive del responsable, con `drive.file`.** La aplicación trabaja siempre con sus archivos
   en el servidor; Drive es solo una copia, nunca donde viven los datos: ninguna pantalla depende de Google. El
   código de Drive vive en su propio módulo, `src/backend/backup/drive/` (pedir el token de acceso, crear la
   carpeta y la marca, subir, listar, borrar), con una frontera angosta: el resto de `src/backend/backup/` llama
   a `upload(file, name)`, `list()`, `remove(id)` y `checkMarker()`. **No hay una interfaz genérica de «proveedor»**
   hasta que exista un segundo proveedor (Constitución 12.4); candidatos: Backblaze B2 o Cloudflare R2.

2. **Aislamiento en cuatro capas, de la más fuerte a la más débil:**
   1. **Capa 1 — la hace cumplir Google:** un **proyecto de Google Cloud por aplicación y ambiente**, con su cliente
      OAuth (el mismo del ingreso de ese ambiente, ADR-0031 §1). Con `drive.file`, cada uno ve solo lo que creó:
      producción no puede leer ni escribir lo de pruebas, ni lo de otro proyecto, ni por error.
   2. **Capa 2 — el árbol:** una raíz común y una carpeta por aplicación, hechas por el responsable a mano; dentro,
      una carpeta por ambiente, creada por la aplicación (§3):
      ```
      Mi unidad/
      └── copias-de-seguridad/                      el responsable, una vez
          ├── ferrebress/                           el responsable, una vez por aplicación
          │   ├── produccion/                       la crea el servidor de producción; el responsable la mueve acá
          │   │   ├── marca-ferrebress-produccion.json
          │   │   ├── ferrebress-produccion-2026-12-20T0600Z-diaria.tar.gz
          │   │   ├── ferrebress-produccion-2026-12-21T0600Z-semanal.tar.gz
          │   │   ├── ferrebress-produccion-2027-01-01T0600Z-mensual.tar.gz
          │   │   └── ferrebress-produccion-2026-12-21T1432Z-manual.tar.gz
          │   └── pruebas/                          la crea el servidor de pruebas
          │       ├── marca-ferrebress-pruebas.json
          │       └── ferrebress-pruebas-2026-12-20T0600Z-diaria.tar.gz
          └── otro-proyecto/
              └── produccion/
                  └── ...
      ```
      Los nombres son estables y para máquinas: minúsculas, sin acentos, en kebab-case. La aplicación es el
      `APP_NAME` de `deploy/app.conf`; el ambiente, `produccion` o `pruebas`. Los dos llegan al contenedor por
      `env` (`BACKUP_APP`, que completa el instalador, y `BACKUP_ENVIRONMENT`, que carga el responsable); sin
      ellos, Administración dice que las copias no están configuradas en el servidor. El responsable nunca renombra una
      carpeta de ambiente: la aplicación la encuentra por su id, no por su nombre, pero las personas sí por el
      nombre.
   3. **Capa 3 — la marca:** al crear su carpeta, la aplicación escribe adentro `marca-<app>-<ambiente>.json` con
      `{ "app", "environment", "installId", "createdAt", "format": 1 }`. `installId` es un UUID v7 que la
      aplicación crea la primera vez y guarda en la base. **Antes de cada subida** lee la marca; si falta o no
      coincide la aplicación o el ambiente, no sube nada, registra el error y avisa (§8). Un `installId` distinto
      con la misma aplicación y ambiente (una restauración en otra máquina) se acepta y se registra.
   4. **Capa 4 — el nombre del archivo:** `<app>-<ambiente>-<AAAA-MM-DD>T<HHMM>Z-<tipo>.tar.gz`, con la hora UTC del
      comienzo y el tipo `diaria`, `semanal`, `mensual` o `manual`. Un archivo que termina en otro lado sigue
      diciendo de dónde es, y `data-copy.sh import` lo usa (§9).
   - **Dentro de la carpeta del ambiente no hay subcarpetas:** el tipo va en el nombre. La retención es una sola
     lista filtrada por nombre, y quien mira ve todas las copias ordenadas por fecha en un solo lugar.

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
   3. **Excepción a «los secretos se cargan solo por la terminal»:** este token llega de Google al servidor sin
      pasar por ninguna persona, chat ni pantalla, que es lo que esa regla protege. El responsable aprueba la
      excepción con este ADR.
   4. El token de refresco se guarda en `data/drive-token` (600, fuera de la base): **nunca entra en una copia**.
   5. Si la aplicación no tiene carpeta, la crea en la raíz de Mi unidad como `<ambiente>` con la descripción
      «Copias de `<app>` `<ambiente>`: moverla a copias-de-seguridad/`<app>`/», escribe la marca y guarda el id
      de la carpeta en la base. Administración muestra «Mové la carpeta `<ambiente>` a
      copias-de-seguridad/`<app>`/ en tu Drive», con un enlace que abre la carpeta en Drive, hasta que la primera
      copia sale bien. Mover la carpeta no le quita el acceso a la aplicación: el acceso de `drive.file` es por
      archivo, no por lugar.
   6. Si ya hay una carpeta guardada y la aplicación la ve con su marca correcta, la usa (reconectar no crea otra).
   7. Aviso al teléfono del responsable: «Ferrebress `<ambiente>`: se conectó Google Drive».
   - **Desconectar** (mismo permiso, con confirmación): revoca el token en Google, borra `data/drive-token` y deja
     de hacer copias; las que están en Drive quedan. Avisa al teléfono: «se desconectó Google Drive». Si Google
     responde `invalid_grant` (el responsable sacó el acceso desde su cuenta), la aplicación hace lo mismo y avisa.

4. **Qué lleva una copia:** un solo `.tar.gz` con el mismo formato que `deploy/data-copy.sh export` (ADR-0032 §9),
   así se restaura con el mismo script:
   - la base, con una copia consistente sin parar (`VACUUM INTO`, como `switch.sh`) y `PRAGMA integrity_check`
     antes de empaquetar; las métricas (ADR-0024) son una tabla de la base y viajan con ella;
   - todo `data/files/`: las fotos de documentos (facturas, remitos, comprobantes, hojas del cuaderno), las
     planillas de proveedores procesadas y pendientes, las capturas de Sugerencias, las fotos de productos y los
     logos de clientes.
   - **Qué no lleva**, con su motivo:
     | Qué | Por qué |
     |---|---|
     | Fotos de ejemplo de la prueba de IA (`files/ai-examples/`) | Nunca salen del servidor, salvo hacia los proveedores de IA que se prueban |
     | Secretos y configuración del servidor (`env`, `ntfy-topic`, `data/drive-token`) | Los rearma el script de instalación y se cargan por SSH |
     | Código y parsers | Ya están en GitHub |
     | Reportes | Se calculan desde la base (ADR-0039) |
     | Registros del servidor | No hacen falta para seguir trabajando |
     | Las copias de `switch.sh` (`~/backups/`) y los archivos temporales | Son copias de la misma base |
   - Se arma en `data/backup-tmp/` con el `tar` de la imagen (sin librería nueva), se verifica (`tar -tzf`), se sube y
     se borra; si `storage.used` no deja lugar para el archivo, no se arma y se avisa.
   - Las fotos de documentos se borran del servidor al procesarlas (ADR-0026 §2), pero las que estén en el disco
     esa noche quedan en las copias mientras se guarden (hasta 12 meses). **Cambia ADR-0026 §2 («No van a los
     respaldos») al aprobarse este ADR.** `data-copy.sh` no cambia: en una mudanza siguen quedando afuera.

5. **Cuándo:**
   - **Todas las noches** a las 03:00 de Argentina, fuera de la ventana de servicio, con un temporizador de systemd
     del usuario de la aplicación (`<app>-backup.timer`, `Persistent=true`: si la máquina estaba apagada, corre al
     arrancar) que corre `<app>-backup.service`: `podman exec <app> <APP_BACKUP_COMMAND>`. `APP_BACKUP_COMMAND` es
     una clave nueva de `deploy/app.conf` (Ferrebress: `node /app/dist/backend/backup.js`); vacía, no se instala
     el temporizador.
   - **Justificación del temporizador (RNF-28):** la copia es mantenimiento (lee la base entera, comprime y sube
     cientos de MB en la VPS compartida) y RNF-16 lo manda fuera de la ventana de servicio. Fuera de la ventana
     no hay ningún evento: nadie usa el sistema. El evento más cercano, el primer pedido del día (ADR-0037), cae
     dentro de la ventana. No existe una alternativa por eventos que cumpla las dos reglas.
   - **«Hacer una copia ahora»** corre lo mismo dentro del servidor, después de responder (tipo `manual`).
   - Una sola copia a la vez: un `INSERT` condicional en `backup_run` (como `daily_run`, ADR-0037); la segunda
     responde «Ya se está haciendo una copia».

6. **Retención** (al terminar cada copia que salió bien, nunca si falló):
   - El tipo de una copia de noche: `mensual` si todavía no hay una mensual buena de ese mes; si no, `semanal` si
     no hay una de esa semana (lunes a domingo, hora de Argentina); si no, `diaria`. Así, si falla la del día 1,
     la mensual es la siguiente que salga bien.
   - Se guardan las últimas **7 diarias, 4 semanales, 12 mensuales y 3 manuales**; la aplicación borra las más
     viejas de cada tipo. Los cuatro números son parámetros de Administración (RF-CF-04), con el mismo permiso y
     confirmación; las diarias, como mínimo 1.
   - Solo borra archivos de su carpeta, creados por ella, con el nombre de su aplicación y ambiente. Borra para
     siempre (`files.delete`), sin pasar por la papelera, que ocupa espacio 30 días.
   - **Pruebas también hace copias**, con retención propia y corta (recomendado: 3 diarias, 1 semanal, 0
     mensuales, 1 manual): así se prueba de verdad el camino que va a usar producción, sin juntar meses de datos
     inventados.

7. **Subida:** subida reanudable de la API de Drive v3 con `fetch`, sin el SDK de Google; token de acceso pedido con
   el de refresco y guardado solo en memoria. Al terminar, compara el `md5Checksum` que devuelve Drive con el del
   archivo local; si no coincide, borra lo subido y la copia falla. Se reintenta tres veces con espera creciente
   ante errores de red o 5xx; una copia de noche que falla no se repite hasta la noche siguiente.

8. **Estado y avisos:**
   - `backup_run` guarda cada intento: inicio, fin, tipo, si salió bien, el código del error (sin datos), el nombre
     y el tamaño del archivo. Se guardan los últimos 100.
   - Administración muestra: «Conectado a la cuenta de Google del responsable» (sin el correo, ADR-0047 §9), la
     última copia (fecha, tamaño, si salió bien y, si no, por qué en palabras simples), cuántas copias se guardan
     por tipo, «Hacer una copia ahora» y «Desconectar». Si la última buena tiene más de 2 días: «La última copia
     buena es de hace N días».
   - **Avisos al teléfono del responsable**, por el canal de ADR-0047 §9, sin secreto nuevo: al conectar, al
     desconectar (también cuando lo hace Google) y cuando una copia falla, con el ambiente y el motivo, nunca con
     datos del negocio.

9. **Restaurar: solo por SSH**, nunca desde una pantalla. Paso a paso en
   [`deploy/oracle/README.md`](../../deploy/oracle/README.md) (sección nueva «Restaurar una copia de Drive»):
   bajar el archivo desde Drive en la compu del responsable, pasarlo por `scp` y correr
   `sudo deploy/data-copy.sh import <archivo>`, que ya deja los datos de antes en `data.before-<fecha>`. `import`
   suma dos controles por el nombre (capa 4): rechaza un archivo de otra aplicación y pide
   `--otro-ambiente` para uno de otro ambiente (por ejemplo, para probar la restauración de producción en pruebas).
   Después de restaurar, Drive queda desconectado (el token no viaja en la copia) y se vuelve a conectar desde
   Administración; la carpeta guardada en la base, si es de otro ambiente, no la ve el cliente de este (capa 1),
   así que la aplicación crea la suya.

10. **Un proyecto nuevo en el mismo Drive** (pasos reutilizables, en `deploy/README.md`, «Usar esta carpeta en otro
    proyecto»):
    1. En Drive, crear `copias-de-seguridad/<app>/` (la raíz ya existe).
    2. Para cada ambiente, un proyecto de Google Cloud propio con su cliente OAuth publicado y `drive.file` en
       *Data Access* (el paso A6 de `deploy/oracle/README.md`, sumando ese alcance).
    3. Copiar `src/backend/backup/` (o su equivalente) y poner `APP_BACKUP_COMMAND` en `app.conf`; el instalador
       pone el temporizador.
    4. En la aplicación, conectar Google Drive y mover la carpeta del ambiente a `copias-de-seguridad/<app>/`.

11. **Primera tarea del plan: probarlo con un cliente real** en pruebas: crear la carpeta y la marca, moverla a
    otra carpeta, subir, listar y borrar después de moverla; y que otro proyecto de Google Cloud con la misma
    cuenta no vea la carpeta. Si algo no se comporta así, el ADR vuelve al responsable antes de seguir.

12. **Privacidad (RF-US-13):** la página dice que las copias se guardan en Google Drive (texto propuesto en
    CU-20). Cambiar el texto es una tarea de construcción.

## Justificación
- **Seguridad y resguardo (1):** una copia diaria fuera de Oracle cumple RNF-01 sin otra máquina. Con `drive.file`,
  un token robado solo alcanza las copias de ese ambiente, no el resto del Drive ni otros proyectos. Solo la
  cuenta de `OWNER_EMAIL` se acepta, y conectar o desconectar pide el permiso exclusivo con confirmación y avisa al
  teléfono. El token nunca pasa por una persona ni entra en una copia. Restaurar solo por SSH evita que una
  sesión robada pise la base. Las cuatro capas hacen que equivocarse de carpeta no mezcle datos.
- **Batería y datos (2):** nada pasa por los dispositivos: el servidor sube directo.
- **Velocidad (3):** de noche, fuera del uso; ninguna pantalla espera a Google.
- **Agentes (4):** un módulo con una frontera de cuatro funciones; el formato de la copia es el de `data-copy.sh`,
  así hay un solo camino de restauración; sin SDK de Google ni librería de `tar`.
- **Disco, memoria, CPU (5–7):** un archivo temporal del tamaño de una copia, que se borra al subir; la subida es
  por partes, sin cargar el archivo en memoria; la CPU se usa de noche.
- **KISS y costo:** el espacio ya está pago; sin proveedor genérico hasta tener dos; sin Picker ni scripts de
  Google en el navegador.

## Lo que se pierde
- **Sin cifrado (riesgo aceptado por el responsable):** quien entre a la cuenta de Google ve todos los datos del
  negocio: clientes con su deuda y CUIT, ventas, costos y fotos de documentos. Mitigaciones: verificación en dos
  pasos en la cuenta, la carpeta sin compartir con nadie y el aviso en Privacidad.
- Un dato borrado en la aplicación (por ejemplo, un cliente que pide que lo borren) sigue en las copias hasta 12
  meses.
- Las fotos de documentos, que hoy nunca salen del servidor salvo hacia la IA, salen a Drive.
- Depender de Google para las copias: si Google corta el acceso o cambia `drive.file`, no hay copias hasta
  arreglarlo (la aplicación sigue andando y avisa).
- Un paso a mano en Drive por ambiente (mover la carpeta) y un proyecto de Google Cloud por ambiente.
- Un temporizador, justificado en §5. Si el contenedor está caído a la noche, no hay copia ni aviso del servidor;
  lo muestra Administración al día siguiente («La última copia buena es de hace N días»).
- La pérdida máxima es un día de trabajo (la copia de la noche anterior); se puede achicar con «Hacer una copia
  ahora» antes de algo riesgoso.
- Una excepción a la regla de los secretos por terminal, solo para este token.
- La copia se restaura entera: no hay restauración de un solo dato.

## Se revisa si
- **Versión futura con cifrado:** la copia se cifra en el servidor con una llave al azar, y esa llave se guarda
  envuelta con la passkey del responsable (WebAuthn PRF): sin la huella del responsable nadie la abre, tampoco
  quien entre a la cuenta de Google. Dos passkeys (por si se pierde un celular) y un código de recuperación impreso
  y guardado fuera del local. Las passkeys están atadas al dominio web (el RP ID, ADR-0031): cambiar de dominio
  obliga a volver a envolver la llave con las passkeys nuevas antes de dar de baja el dominio viejo.
- Aparece un segundo proveedor (S3 compatible: Backblaze B2 o Cloudflare R2): recién entonces se arma la interfaz
  común a los dos.
- La prueba con un cliente real (§11) no se comporta como se describe.
- Una copia pasa de 2 GB o tarda más de 30 minutos.
- Google pone `drive.file` como alcance sensible o restringido.

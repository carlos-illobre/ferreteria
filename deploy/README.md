# deploy/

Todo lo del despliegue de Ferrebress (ADR-0032 §1), escrito para que sirva de base a otras aplicaciones en la
misma máquina: lo genérico toma de [`app.conf`](app.conf) todo lo propio de la aplicación. Lo común a cualquier
Ubuntu vive acá; lo de un proveedor, en `deploy/<proveedor>/` con su README (hoy solo
[oracle](oracle/README.md), la guía de instalación y operación para el responsable y para agentes). Sumar un
proveedor es sumar una carpeta cuyo `install.sh` hace lo propio de ese proveedor y después corre
`install-common.sh` con los mismos parámetros.

**Repositorio público:** acá nunca se escribe un secreto ni nada que identifique la máquina (IP, nombres de
host, dominio, carpetas, usuarios de administración, otras aplicaciones). Todo eso se pasa al
instalar o vive en el servidor (`env`). Los comentarios citan ADR de este repositorio (`docs/adr/`).

## Archivos: genérico y propio de la aplicación

**Genérico:** se copia tal cual a otro proyecto. **Propio:** se escribe para cada aplicación.

| Archivo | Qué es | |
| --- | --- | --- |
| `app.conf` | Lo propio de la aplicación que leen todos los scripts, un comentario por valor ([abajo](#appconf)) | Propio |
| `Dockerfile` | La imagen, construida en GitHub para ARM64 y publicada en GHCR con el commit y como `:main` (ADR-0041 §6); el commit va también en la etiqueta `org.opencontainers.image.revision`; la imagen final no trae con qué instalar programas (npm, corepack, yarn, apk, pip). Trae Python, solo para comprobar las planillas (ADR-0067 §5): en el servidor no hay que instalar nada | Propio |
| `../.dockerignore` | Lo único que entra al build (lista de permitidos); también decide qué cambios construyen imagen | Propio |
| `env.example` | Los nombres de la configuración y los secretos, nunca sus valores; todos llegan al contenedor (el tema de ntfy no va acá) | Propio |
| `site.caddy` | El bloque del sitio para el Caddy compartido: HTTPS y pasar el pedido. Las cabeceras de seguridad, los topes de tamaño y la compresión son de la aplicación (ADR-0068); repite las cabeceras solo donde la aplicación no mandó ninguna (`?`; una prueba del backend las compara); `@DOMAIN@` y `@SOCKET@` (el socket de la aplicación, [abajo](#cómo-se-conecta-caddy-con-cada-aplicación-socket)) se completan al instalar | Propio |
| `app-setup.sh` | Opcional: los pasos propios de la instalación y sus opciones (Ferrebress: `--email` y `--email-again`, el primer correo autorizado, dos veces) y lo que nunca sale del servidor en una mudanza (las fotos de documentos, ADR-0026 §2) | Propio |
| `sql.sh` | Una sentencia SQL sobre la base, dentro del contenedor, con parámetros (ADR-0032 §8); la que escribe pide `--instalacion <nombre>` (RF-CF-24) | Genérico para una imagen Node con `better-sqlite3` y `DB_FILE`; si no, se reescribe o se borra |
| `install-common.sh` | Instalar, restaurar o poner al día, idempotente: paquetes y cosign, usuario, el socket y su grupo, Quadlet, `env` y el tema, imagen firmada, `app-setup.sh`, despliegue automático, sitio de Caddy, verificación. Root no escribe nada dentro de la carpeta del usuario: lo hace como ese usuario | Genérico |
| `install-room.sh` | Lo usa el anterior: si hay lugar para una instalación más, y la prioridad y el disco propio de producción ([abajo](#varias-instalaciones-en-una-máquina)) | Genérico |
| `install-address.sh`, `old-address.caddy` | El cambio de dirección: las dos abren la aplicación y después la vieja dice cuál es la nueva ([guía](oracle/README.md#cambiar-la-dirección)). El texto de la página es de la aplicación | Genérico / propio |
| `google.sh` | La parte de Google de una instalación, en Cloud Shell: crea el proyecto y prende su API con `gcloud`; para lo demás abre cada página con sus valores para pegar ([guía](oracle/README.md#5-ingreso-con-google-a6)) | Propio |
| `google-keys.sh` | En el servidor: pide el cliente de Google del ingreso, lo prueba con Google y lo guarda en `env`, sin mostrar el secreto | Propio |
| `uninstall.sh` | Saca una instalación de la máquina, solo lo suyo; pide `--instalacion <nombre> --borrar-datos` | Genérico |
| `install-caddy.sh` | Lo usa el anterior: instala Caddy si no hay, suma el sitio al Caddy compartido sin reemplazar su configuración, lo recarga (o lo reinicia una sola vez, para que tome el grupo del socket) y verifica HTTPS, salud y cabeceras | Genérico |
| `install-web.sh`, `web.socket`, `web.service` | Con `--sin-caddy`, lo de [otro servidor web](#con-otro-servidor-web): quién abre el socket, o el puerto local que systemd le pasa; verifica y dice qué falta | Genérico |
| `app-user.sh` | Lo usan los scripts: lee `app.conf` y el archivo del ambiente del clon ([abajo](#varias-instalaciones-en-una-máquina)), dice a qué instalación hablan, el usuario de la aplicación, la carpeta de root del despliegue, el socket y su grupo, `as_app` y `write_as_app`, las plantillas (`render`) y la revisión de `app.conf` | Genérico |
| `app.container` | Plantilla del contenedor como Quadlet de Podman (ADR-0045): sin puerto, la carpeta del socket, topes, protecciones, registros | Genérico |
| `listen.service`, `deploy.service` | Plantillas de las dos unidades de systemd del usuario: la que escucha el aviso y la que despliega | Genérico |
| `switch.sh` | El despliegue (ADR-0032 §5): la imagen `:main`, o `sudo deploy/switch.sh --instalacion <nombre> <commit>` para volver atrás (en preproducción, la única forma), o `--volver` para la de antes; en producción, sin argumentos, la aprobada (`:estable`); solo una imagen firmada | Genérico |
| `build-here.sh` | Sin GitHub Actions: construye en el servidor una versión de `main` y la pone con `switch.sh` ([abajo](#construir-en-el-servidor-cuando-github-no-construye)) | Genérico |
| `signature.sh` | Las firmas de la imagen (ADR-0041 §6): instala cosign fijado por su SHA-256 y comprueba que la imagen la firmó `deploy.yml` en `main` para ese commit, y la aprobación para producción, de `publicar.yml` | Genérico |
| `ntfy-listen.sh` | Escucha el tema secreto de ntfy con una conexión saliente y arranca el despliegue (ADR-0032 §4) | Genérico |
| `data-copy.sh` | Exporta e importa los datos para mudar de máquina; importar pide `--instalacion <nombre>` (RF-CF-24) | Genérico |
| `backup-restore.sh` | Restaura una copia de Google Drive por SSH, o hace el simulacro, con la orden de la aplicación (`APP_RESTORE_COMMAND`); deja la base de antes al lado; baja una copia a una carpeta de root para llevarla a preproducción ([abajo](#copias-de-seguridad-en-google-drive)) | Genérico |
| `oracle/install.sh`, `oracle/firewall.sh` | `install-common.sh`, que corre lo propio de Oracle (abre 80 y 443 en el firewall de su imagen, ufw o iptables) recién cuando pasaron sus revisiones (`PROVIDER_STEP`) | Genérico para Oracle |
| `test-kit.sh`, `*_test.sh` | Las pruebas (`pnpm checks`), cada una para esta aplicación y para otra inventada | Genérico |
| `../.github/workflows/imagen.yml` | Construye la imagen al lado de la revisión de `main` (la llama `revision.yml`), comprueba su peso y la deja en un artefacto, con su SHA-256 en el registro del trabajo, sin publicar; lee `app.conf` | Genérico |
| `../.github/workflows/deploy.yml` | «Despliegue»: si la revisión pasó, publica la imagen del artefacto (solo con el SHA-256 de ese registro, `tools/ci/image-sha.mjs`), la firma, avisa y espera la salud; lee `app.conf` | Genérico |
| `../.github/workflows/publicar.yml` | «Pasar a producción»: a mano y con la aprobación del responsable, la versión que corre en pruebas pasa a `:estable` (`tools/ci/approval-summary.mjs` escribe qué trae desde la última aprobada, `tools/ci/approved-commit.sh`) | Genérico |
| `../.github/workflows/revision.yml` (trabajo `cambios`), `../tools/ci/` | Decide qué corre un cambio: `changes.mjs` (documentación o código; si cambió la imagen), `docs-only.sh`, `main-image-commit.sh` (el commit de `:main`, solo si está firmada); `url-dependencies.mjs` audita las dependencias instaladas desde una dirección y `python-dependencies.mjs`, las de Python; `image-sha.mjs` compara la imagen bajada con el SHA-256 del registro que la construyó | Genérico; las carpetas de código de `changes.mjs` se ajustan si el proyecto tiene otra estructura |

## app.conf

Bash con asignaciones solas; cada valor tiene su comentario en el archivo. `install-common.sh` revisa la forma de
cada uno antes de cambiar nada, y el servidor guarda una copia de root en `/usr/local/lib/<APP_NAME>-deploy/`.

| Clave | Para qué |
| --- | --- |
| `APP_NAME` | Un solo nombre para todo: usuario de Linux, contenedor, servicios `<nombre>.service`, `<nombre>-listen.service` y `<nombre>-deploy.service`, sitio `<nombre>.caddy` y carpetas de estado. En un clon de producción o de preproducción, `<nombre>-<ambiente>` ([abajo](#varias-instalaciones-en-una-máquina)) |
| `APP_HEALTH_PATH`, `APP_VERSION_FIELD` | La ruta de salud y el campo del JSON que dice el commit exacto |
| `APP_DATA_DIR` | La carpeta del contenedor con todo el estado; se monta `~<nombre>/data` |
| `APP_IMAGE_UID` | El uid con que corre la imagen, mapeado al usuario de la aplicación |
| `APP_DB_FILE` | La base SQLite dentro de `data/`, que se copia antes de cada cambio de versión; vacío si no hay base (no hay copia) |
| `APP_MEMORY`, `APP_CPUS` | Los topes del contenedor |
| `APP_MAX_IMAGE_BYTES` | Lo más que puede ocupar la imagen (`deploy.yml` falla si se pasa) |
| `APP_SECURITY_HEADERS` | Las cabeceras que la instalación exige en la salud a través de Caddy |
| `APP_RESTORE_COMMAND` | La orden, dentro del contenedor, que lista, prueba, baja y prepara una copia para `backup-restore.sh`; vacía si la aplicación no tiene copias |

La imagen no se configura: es siempre `ghcr.io/<dueño>/<repositorio>` (en minúsculas) del repositorio de GitHub
del que viene el clon del servidor, el mismo que publica `deploy.yml`.

## Qué queda en el servidor

Con `<app>` = `APP_NAME`:

- Usuario `<app>`: de sistema, sin contraseña, sin SSH, sin shell, `linger` activado. Su carpeta (700) tiene
  `data/` (todo el estado, la única montada en el contenedor; carpeta 700, archivos 600), `backups/` (las copias
  de la base, 700, fuera del contenedor), `env` (600, lo recibe el contenedor), `ntfy-topic` (el tema, 600, no lo
  recibe) y su Quadlet en `~/.config/containers/systemd/<app>.container`. Todo lo de esa carpeta lo escribe el
  usuario, nunca root: el usuario podría cambiar cualquier ruta por un enlace a un archivo del sistema.
- Servicio `<app>.service` de ese usuario, generado por Quadlet; sin ningún puerto: escucha en el socket
  `/run/<app>-web/http.sock` ([abajo](#cómo-se-conecta-caddy-con-cada-aplicación-socket)).
- El grupo `<app>-web`, cuyo único miembro es el usuario de Caddy, y `/etc/tmpfiles.d/<app>-web.conf`, que crea
  la carpeta del socket en cada arranque de la máquina.
- El sitio `<app>.caddy`: junto al Caddyfile principal más una línea `import` agregada al final, o, con
  `--caddy-sites-dir`, en una carpeta de sitios que el Caddyfile principal ya importa, que entonces no se toca
  (se comprueba con `caddy adapt`). Dónde quedó: `/usr/local/lib/<app>-deploy/caddy-site`, que reusa la próxima
  instalación.
- El despliegue automático: `/usr/local/lib/<app>-deploy/` (de root, 755, fuera de la carpeta del usuario) con
  las copias de `switch.sh`, `signature.sh`, `ntfy-listen.sh`, `app.conf` y `app-user.sh` (en preproducción, el
  archivo del ambiente en lugar de `ntfy-listen.sh`), su `cosign`, `clone`, con la carpeta del clon que la instaló, y,
  si alguna vez se construyó ahí, `built/` (las notas de [`build-here.sh`](#construir-en-el-servidor-cuando-github-no-construye));
  `~<app>/.config/systemd/user/` con `<app>-listen.service` y `<app>-deploy.service`, las dos activadas, y, si la
  máquina permite espacios de nombres de usuario, `<app>-listen.service.d/sandbox.conf`. Estado en
  `~<app>/.local/state/` (`<app>-listen/last-id`, `<app>-deploy/`). El tema de ntfy lleva solo los avisos de
  despliegue: si una instalación anterior dejó unidades `<app>-notice.*`, el instalador las apaga y las borra.
- `old-domain`, en la misma carpeta, con la dirección de antes mientras dura un cambio de dirección.
- `cosign` en `/usr/local/lib/<app>-deploy/`, uno por instalación (el instalador de otra nunca lo cambia), la versión
  fijada en `signature.sh` y comprobada por su SHA-256; `signature.sh` usa el que tiene al lado y, sin él (CI), el del
  `PATH`.
- Con `--ambiente`, `BACKUP_APP` (el `APP_NAME` de `app.conf`) y `BACKUP_ENVIRONMENT` (`produccion`, `pruebas` o
  `preproduccion`) en el Quadlet (`Environment=`, que manda sobre `env`): los nombres de las copias en Google Drive.
  No van en `env`, así editarlo nunca cambia el ambiente; los que dejó ahí una instalación anterior se borran. Un
  servidor no cambia de ambiente: otro valor frena la instalación.
- **Una instalación que ya está se cambia solo con un comando que la nombra:** con la instalación en la máquina, sin
  `--ambiente` (un clon de preproducción lo dice solo), con otro ambiente o con otro `--domain` que el de su sitio de
  Caddy, el instalador frena antes de cambiar nada. Un clon instala una sola instalación: otro nombre desde un clon
  que ya instaló una frena. Con una versión instalada, `--commit` de otra frena y manda a `switch.sh`, que copia la
  base y vuelve atrás si no arranca.
- Un agregado de systemd solo para ese usuario, `/etc/systemd/system/user@<uid>.service.d/<app>.conf`, para que
  valgan los topes de CPU y memoria.
- Comandos como ese usuario desde una sesión de administración: `sudo runuser -u <app> -- env -C /home/<app>
  XDG_RUNTIME_DIR=/run/user/$(id -u <app>) <comando>` (lo que hace `as_app`).

## Varias instalaciones en una máquina

ADR-0032 §12. Pruebas, producción y preproducción pueden vivir en la misma máquina: cada una con **su clon**, su nombre y
su dirección. No comparten nada más que la máquina y Caddy.

| | Nombre | Cómo cambia de versión |
| --- | --- | --- |
| Pruebas (`--ambiente pruebas`) | `<APP_NAME>` | Sola, con cada merge a `main` |
| Producción (`--ambiente produccion`) | `<APP_NAME>-produccion` | Cuando el responsable aprueba en GitHub la que corre en pruebas ([guía](oracle/README.md#pasar-una-versión-a-producción)) |
| Preproducción (`--ambiente preproduccion`) | `<APP_NAME>-preproduccion` | Cuando lo pide el responsable |

- El instalador deja el ambiente en `deploy/ambiente` de ese clon (de root, fuera de git), y todos sus scripts hablan con
  esa instalación. Sin ese archivo, el nombre es `APP_NAME` solo: pruebas, o una producción instalada antes así.
- **Antes de instalar** mira que haya lugar: memoria disponible para el tope de cada instalación (`APP_MEMORY`) más 512 MB, y en
  el disco 15 GB para producción (5 para otra) dejando libre el 10 % (5 GB como mínimo).
- **Producción primero:** más peso en el procesador (`user-<uid>.slice.d/`), la última en cortarse si falta memoria
  (`user@<uid>.service.d/`) y, con otra instalación al lado, un disco propio de 15 GB: `/var/lib/<nombre>-disk.img`, montado en
  `/home/<nombre>` por `home-….mount`. El instalador comprueba que esté reservado entero; un `fstrim -a` a mano lo suelta, y volver a correr el
  instalador lo toma otra vez. Agrandarlo, sin parar nada:
  ```sh
  sudo fallocate -l 30GB /var/lib/<nombre>-disk.img
  disco=$(findmnt -no SOURCE /home/<nombre>) && sudo losetup -c "$disco" && sudo resize2fs "$disco"
  ```
- **Sacar una:** `sudo <clon>/deploy/uninstall.sh --instalacion <nombre> --borrar-datos`. Las demás no se enteran.

## Preproducción: el archivo del ambiente

Una instalación de preproducción (ADR-0057) vive en la máquina de producción, aparte: su propio clon del
repositorio, instalado con `--ambiente preproduccion --commit <commit>`. El instalador deja en ese clon
`deploy/ambiente` (fuera de git por `.gitignore`, de root, 644), que dice `preproduccion`, y una copia al lado de
`app.conf` en la carpeta de root. `app-user.sh` lo lee después de `app.conf`:

- **El nombre:** `APP_NAME` pasa a ser `<APP_NAME de app.conf>-preproduccion` para todo lo que sale de él (usuario,
  carpeta, contenedor, servicios, socket y su grupo, sitio de Caddy, `/usr/local/lib/<nombre>-deploy/`), y
  `check_app_conf` revisa ese nombre. `BACKUP_APP` sigue siendo el `APP_NAME` de `app.conf`: es el nombre de las
  copias de producción que restaura. `switch.sh` saca el mismo nombre de la copia de root.
- **Un clon no cambia de ambiente:** un clon con el archivo y otro `--ambiente` frena antes de cambiar nada; sin
  `--ambiente`, sigue siendo del suyo. Un archivo que dice otra cosa que `produccion` o `preproduccion` frena cualquier
  script. El de producción no puede pasar a preproducción (la carpeta de root de producción lo anotó), y un clon que
  perdió el archivo frena sin `--ambiente`.
- **Sin despliegue automático:** ni tema de ntfy, ni `<nombre>-listen.service` ni su script `ntfy-listen.sh`, ni
  `<nombre>-deploy.service` (si estaban, el instalador los apaga y los borra). La primera instalación pide `--commit`; volver a correrla sin
  `--commit` deja la imagen que corre (comprueba otra vez su firma). `switch.sh` sin commit frena; con un commit,
  como siempre: solo una imagen firmada por `deploy.yml` en `main`.
- **Cada script dice a qué instalación habla** antes de hacer nada: `Instalación: <nombre> (<ambiente>)`
  (`install-common.sh`, `switch.sh`, `backup-restore.sh`, `data-copy.sh` y `sql.sh`; el ambiente, el del instalador,
  el del archivo o el instalado, del Quadlet). Cada orden que cambia la base o la versión pide además el nombre:
  `switch.sh` con un commit, `backup-restore.sh` al restaurar, `data-copy.sh import` y las sentencias de `sql.sh` que
  escriben (RF-CF-24). El despliegue automático (`switch.sh` sin argumentos) no lo pide.

Lo que queda en el servidor con preproducción: todo lo de [arriba](#qué-queda-en-el-servidor) dos veces, con
`<app>` y con `<app>-preproduccion`, salvo que preproducción no tiene `ntfy-topic`, `ntfy-listen.sh` ni las dos
unidades del despliegue automático. Las dos instalaciones comparten solo el Caddy compartido y la máquina; los topes de
`app.conf` (`APP_MEMORY`, `APP_CPUS`) valen para cada contenedor. Paso a paso:
[oracle/README.md](oracle/README.md#preproducción).

## Reglas de estos scripts

- Bash, `set -euo pipefail`, idempotentes, no interactivos; pasan `shellcheck -x`.
- Solo agregan: nunca reemplazan la configuración principal de Caddy, ni vacían reglas del firewall, ni tocan
  otros usuarios, contenedores o servicios. El Caddyfile principal recibe como mucho una línea `import` (ninguna
  con `--caddy-sites-dir`), y todo archivo tocado vuelve atrás si `caddy validate` falla o Caddy no recarga.
- Caddy se **recarga**, nunca se reinicia, salvo una vez por aplicación: cuando su usuario entra al grupo del
  socket ([abajo](#el-grupo-nuevo-y-el-reinicio-de-caddy)). Sumar el usuario de Caddy a un grupo es lo único
  que estos scripts cambian de él.
- Ningún nombre de la aplicación escrito en un script genérico: sale de `app.conf`.
- Mensajes al responsable en castellano; comentarios en inglés, solo el porqué, con el ADR que siguen.
- Nada corre por reloj (RNF-28): el healthcheck de Podman está apagado (`--no-healthcheck`); systemd reinicia el
  contenedor solo cuando falla.

## Despliegue automático (ADR-0032 §4–5, ADR-0041 §2 y §4)

1. En cada push a `main`, «Revisión» construye la imagen al lado de los chequeos (`.github/workflows/imagen.yml`,
   en un runner ARM64, solo lectura): comprueba su peso y la deja en el artefacto `imagen` de la corrida, sin
   publicarla, con el SHA-256 del archivo en el registro de ese trabajo. `.github/workflows/deploy.yml` corre cuando toda esa corrida termina bien (si la revisión falla,
   nada se publica ni se despliega): el trabajo `imagen` compara el
   commit con el de la imagen publicada `:main` (`tools/ci/main-image-commit.sh`, `tools/ci/changes.mjs`). Solo
   si cambió un archivo de la imagen (según `.dockerignore`, más `deploy/Dockerfile`, `.dockerignore`,
   `imagen.yml` y `deploy.yml`) baja el artefacto y lo usa solo si su SHA-256 es el que dice el registro del
   trabajo que lo construyó (`tools/ci/image-sha.mjs`: cualquier trabajo de la corrida podría reemplazar el
   artefacto, ninguno escribe el registro de otro) y su etiqueta dice ese commit; publica
   `ghcr.io/<dueño>/<repositorio>:<commit>`, la firma con cosign sin claves
   (`cosign sign -a commit=<commit>`: un certificado de un solo uso de Sigstore para la identidad de
   `deploy.yml` en `refs/heads/main`, con el permiso `id-token: write` y ningún secreto), comprueba la firma como
   el servidor y recién entonces mueve `:main` al mismo digest;
   después el trabajo `servidor` (ambiente `pruebas`) manda un mensaje **vacío** a
   `https://ntfy.sh/<DEPLOY_NTFY_TOPIC>` y espera hasta 10 minutos que `<DEPLOY_URL><APP_HEALTH_PATH>` informe
   exactamente el commit. Los dos son secretos del ambiente, así que los registros públicos los tapan; sin ellos
   solo deja un aviso. Un merge que no cambia ningún archivo de la imagen no publica ni avisa: el resumen de
   la corrida dice en qué commit sigue el servidor. El commit de `:main` cuenta solo si su firma es de
   `deploy.yml` en `main` para ese commit; si no, publica.
2. `ntfy-listen.sh` mantiene `GET https://ntfy.sh/<tema>/json?since=<último id o 12h>`, con la dirección
   pasada a `curl` por su entrada (`-K -`), nunca en sus argumentos, que cualquier usuario de la máquina lee. De
   cada línea (como
   mucho 4 KiB; las más largas se descartan enteras) lee solo `id` (anclado al principio) y `event`; por cada
   `message` corre `systemctl --user start --no-block <app>-deploy.service`, y de todos guarda el id. El
   contenido no puede inventar un campo, porque sus comillas llegan escapadas. Termina si no llegan
   datos en 2 minutos (ntfy manda una señal cada 45 s); systemd lo vuelve a arrancar a los 10 s.
3. `switch.sh` (como `<app>`, con `flock`): baja `:main` y lee su digest y su commit (etiqueta
   `org.opencontainers.image.revision`; sin ella falla); si ese digest es el de `Image=`, no hace nada (ni copia
   ni reinicio). Antes de que exista `:main`, la imagen del último commit de `main` (`git ls-remote`); sin GHCR,
   sigue la versión actual y termina sin error. Después espera la instancia si está arrancando; no cambia dentro
   de los 60 s del último cambio; **comprueba la firma** (`signature.sh verify`: `cosign verify` con la
   identidad `https://github.com/<dueño>/<repositorio>/.github/workflows/deploy.yml@refs/heads/main`, el emisor
   de GitHub Actions y la anotación `commit=<commit>`; sin ella falla sin tocar nada: cualquiera que pueda
   empujar una rama puede publicar en GHCR y mover `:main`, pero no firmar como `deploy.yml` en `main`); copia
   la base si `APP_DB_FILE` no está vacío (`VACUUM INTO` con el `python3` de la máquina, en
   `~/backups/<hora UTC>-<commit anterior>.db`, 600, las últimas 5; el commit, solo si tiene forma de commit, si
   no `unknown`); escribe
   `Image=<imagen>@<digest>`, reinicia y espera hasta 2 minutos exactamente el commit en la salud, por el socket; si no llega, vuelven el
   `Image=` anterior y la copia de la base, y falla. Al final borra todas las imágenes menos la actual y la
   anterior. Con un commit (`sudo deploy/switch.sh --instalacion <nombre> <commit>`): la imagen de ese commit,
   también firmada; nada si la salud ya lo informa. Sin lugar en el disco para el doble de la base, no copia ni
   despliega.

**En producción** (ADR-0041 §6) `switch.sh` sin argumentos toma `:estable` en vez de `:main`, y solo si `signature.sh approval`
encuentra la firma de `publicar.yml` en `main` para ese commit, dada después del último cambio de versión hecho en ese servidor
(`~/.local/state/<app>-deploy/approved`, en segundos). Su `<app>-deploy.service` no arranca con la máquina: solo con un aviso.

Las copias instaladas de `switch.sh`, `signature.sh`, `ntfy-listen.sh`, `app.conf` y `app-user.sh`, las unidades,
cosign y el sitio de Caddy cambian en el servidor solo cuando se vuelve a correr el instalador, nunca con un despliegue
(`build-here.sh` pone al día los scripts que usa `switch.sh` y cosign, nada más).

El tema vive en `~<app>/ntfy-topic` (600), no en `env`, así el contenedor no lo recibe: 64 caracteres
hexadecimales de `openssl`, nunca mostrados por los scripts (si una instalación anterior lo dejó en `env`, el
instalador lo pasa a su archivo). En GitHub es el secreto `DEPLOY_NTFY_TOPIC`. ntfy decide solo cuándo se entera
el servidor de una versión, nunca qué despliega.

## Construir en el servidor cuando GitHub no construye

`sudo <clon>/deploy/build-here.sh [--commit <commit completo>] [--yes]` (ADR-0032 §11): la salida mientras GitHub Actions
no da máquinas, y el plan B después. Necesita la aplicación ya instalada y el clon al día; no hace falta volver a
correr el instalador.

1. Lee los commits de `main` por HTTPS del `origin` del clon, elige el último (o el de `--commit`, que tiene que haber sido
   una versión de `main`), lo muestra con su número y pregunta. Si ya corre, termina ahí.
2. Baja el código de ese commit a `~<app>/build/` (nunca los archivos del clon) y construye con `deploy/Dockerfile` y los
   argumentos de `imagen.yml`, en la unidad `<app>-build.service` del usuario: `Nice=19`, un procesador, 3 GB. Usa un
   almacén de Podman aparte, que se borra al terminar o al cortarse, así que cada vez baja todo de nuevo.
3. Pasa la imagen al almacén de la aplicación como `localhost/<app>:<commit>`. Root anota en
   `/usr/local/lib/<app>-deploy/built/<digest>` el commit y todos los anteriores, y en `built/repository`, de dónde salen
   las imágenes firmadas.
4. Pone al día las copias de root (`switch.sh`, `signature.sh`, `app.conf`, `app-user.sh`, cosign) y corre
   `switch.sh --construida`: copia de la base, reinicio, salud y vuelta atrás, como siempre.

Sale con 0 si la versión pedida quedó corriendo (o ya corría), 1 si no (sigue la de antes), 2 por una opción mal escrita y
129, 130 o 143 si se cortó. Dos a la vez no corren; un despliegue automático en el medio gana, y el comando lo dice.

Con una versión construida ahí corriendo: `switch.sh` sin argumentos deja la que corre si `:main` es más vieja, y toma
la firmada si es del mismo commit o más nueva; el instalador la deja como está; cada script avisa que no tiene firma de
GitHub. Un `Image=localhost/…` sin su nota no lo acepta ninguno. En preproducción no se construye (RF-CF-25).

## Cómo se conecta Caddy con cada aplicación: socket

Escrito para un agente que prepara una aplicación **nueva** en esta máquina: es la estrategia de todas las
aplicaciones hechas con esta carpeta (ADR-0043 §1 y §3). Nada de esto va en `app.conf`: todo sale de `APP_NAME`
(`app-user.sh`). Con `<app>` = `APP_NAME`.

### Por qué un socket y no un puerto

- **Cerrado a los demás procesos de la máquina.** Un puerto en `127.0.0.1` lo abre cualquier programa de
  cualquier usuario: así puede mandar `X-Forwarded-For` con
  la dirección que quiera, por ejemplo para esquivar el límite de intentos de ingreso. Un socket Unix es un
  archivo con permisos: solo lo abren el usuario de la aplicación y Caddy.
- **Sin choques de puertos:** no hay puerto que elegir, anotar ni cuidar entre aplicaciones.
- **Sin secreto entre Caddy y la aplicación:** quién es el proxy lo dicen los permisos del archivo, no un
  encabezado secreto que haya que guardar y rotar.

### Qué queda en la máquina

| Qué | Dónde | Dueño, grupo y permisos |
| --- | --- | --- |
| El grupo `<app>-web` | `/etc/group` | Su único miembro es el usuario con que corre Caddy |
| La carpeta del socket | `/run/<app>-web/`; la crea `systemd-tmpfiles` en cada arranque con `/etc/tmpfiles.d/<app>-web.conf` (en `/run`: un socket viejo no sobrevive a un reinicio de la máquina) | `<app>`, grupo `<app>-web`, `2710`: el dueño entra y escribe; el grupo solo la atraviesa, sin listarla; el bit setgid hace que lo creado adentro sea del grupo |
| El socket | `/run/<app>-web/http.sock`; dentro del contenedor, `/run/web/http.sock` (`LISTEN_SOCKET`) | `<app>`, grupo `<app>-web`, `660` |

**Menor privilegio:** Caddy no entra al grupo propio del usuario de la aplicación, y la carpeta de ese usuario
sigue en `700`: el grupo `<app>-web` le da solo abrir el socket. No lee `data/`, `env`, `ntfy-topic` ni
`backups/`. Los demás usuarios no llegan ni a la carpeta.

### El Quadlet

En `app.container`, sin `PublishPort`:

```ini
Volume=/run/<app>-web:/run/web
Environment=LISTEN_SOCKET=/run/web/http.sock
UserNS=keep-id:uid=<APP_IMAGE_UID>,gid=<APP_IMAGE_UID>
```

`UserNS=keep-id` hace que el usuario de la imagen sea, en la máquina, el usuario de la aplicación: el socket es
suyo y no de un uid subordinado. El grupo `<app>-web` no existe dentro del contenedor (ahí se ve como `nogroup`),
pero el núcleo igual se lo pone al socket por el setgid de la carpeta. Comprobado con Podman 4.9 sin root, con
`--read-only`, `--umask=0077` y sin capacidades: el socket queda `srw-rw---- <app> <app>-web`, un miembro del
grupo se conecta y otro usuario recibe «Permission denied».

### La línea de Caddy

En `site.caddy`, `reverse_proxy unix/@SOCKET@`, que el instalador completa como
`reverse_proxy unix//run/<app>-web/http.sock`. Caddy pone en `X-Forwarded-For` la dirección del cliente e ignora
la que manda el cliente (no tiene `trusted_proxies`).

### El grupo nuevo y el reinicio de Caddy

Un proceso toma sus grupos al arrancar: recargar Caddy no le da uno nuevo. La primera instalación de cada
aplicación suma el usuario de Caddy a `<app>-web` y, solo si el Caddy que corre todavía no tiene ese grupo (lo
mira en su proceso), lo **reinicia una vez** en lugar de recargarlo: todos los sitios de la máquina se cortan unos
segundos. El instalador lo dice («Caddy: reiniciado una sola vez…»). Las instalaciones siguientes solo recargan.
Si el reinicio falla, los archivos vuelven a como estaban y Caddy arranca otra vez con ellos. Si Caddy corre
como root, no hace falta grupo ni reinicio.

**En otra máquina, avisar al responsable antes de instalar:** el reinicio corta todos los sitios que sirve
Caddy, no solo el de la aplicación nueva. Elegir con él un momento de poco uso.

### Probarlo a mano

```sh
sudo ls -la /run/<app>-web/                     # srw-rw---- <app> <app>-web ... http.sock (como root)
sudo curl -s --unix-socket /run/<app>-web/http.sock http://localhost<APP_HEALTH_PATH>   # la salud, sin Caddy
sudo -u nobody curl -s --unix-socket /run/<app>-web/http.sock http://localhost/; echo $?   # 7: otro usuario no entra
grep Groups /proc/$(systemctl show -p MainPID --value caddy)/status   # el Caddy que corre: incluye el gid de <app>-web
getent group <app>-web                          # ese gid y el usuario de Caddy
curl -s https://<subdominio><APP_HEALTH_PATH>   # a través de Caddy; un 502 es que Caddy no llega al socket
```

`sudo -u <usuario de Caddy> curl …` toma los grupos de `/etc/group` en ese momento: dice si el usuario ya tiene
el grupo, no si el Caddy que corre lo tomó (eso lo dice `/proc/<pid>/status`).

### Lo que tiene que hacer la aplicación

- Con `LISTEN_SOCKET` definida, escuchar en esa ruta y en ningún puerto; sin ella, en su puerto de siempre
  (desarrollo, pruebas, e2e).
- Antes de escuchar, borrar lo que haya en esa ruta **solo si es un socket** (lo deja un proceso que murió sin
  cerrar); cualquier otra cosa hace fallar el arranque.
- Después de escuchar, poner `660` explícito: el contenedor corre con `umask 0077`, que lo dejaría `600`, y
  Caddy no entraría.
- Confiar en `X-Forwarded-For` (la última dirección, la que escribe Caddy) **solo** en lo que llega por el
  socket o de un proxy declarado (`TRUSTED_PROXIES`); de cualquier otro por TCP, usar la dirección de la conexión.
- Poner ella sus cabeceras de seguridad, sus topes y su compresión, y con `SITE_HOSTS` abrir solo con esas direcciones (ADR-0068).
- En Ferrebress: `src/backend/app/startServer.ts` y `src/backend/app/clientIp.ts`, con sus pruebas.

### Límites

- **Solo en la misma máquina:** el servidor web y la aplicación comparten el sistema de archivos. Una aplicación en otra
  máquina necesita otra estrategia.
- **Una plataforma que no puede escuchar en un socket Unix** queda fuera de esta plantilla: necesitaría un
  `PublishPort=127.0.0.1:<puerto>:<puerto>` hecho a mano, y creerle `X-Forwarded-For` solo a quien diga `TRUSTED_PROXIES`
  (ADR-0068 §4). La mayoría de los servidores web (Node,
  Python, Go, Ruby, PHP-FPM) pueden.
- **La salida a internet** (APIs, ntfy) sigue por la red sin root de Podman (`slirp4netns` o `pasta`).

### Rendimiento

Lo que entra ya no pasa por el reenvío de puertos de Podman sin root (`rootlessport`, un proceso por contenedor
que copia cada pedido entre la máquina y el contenedor): Caddy escribe directo en el socket. Se espera algo
menos de memoria (`rootlessport` deja de contar en `host.engineOverhead`) y algo menos de latencia por pedido; la
salida a internet no cambia. La medición, antes y después, está en el pedido al agente de
[oracle/README.md](oracle/README.md#si-la-instalación-la-hace-un-agente).

## Con otro servidor web

ADR-0068. Caddy es lo que pone el instalador si no se le dice otra cosa. Donde la máquina usa otro servidor web (nginx, Traefik, el
proxy de un panel), `--sin-caddy` lo deja afuera: no lo instala ni lo toca, y HTTPS queda a cargo del que haya. Todo lo demás es igual:
la aplicación sigue escuchando solo en su socket, y `switch.sh`, volver atrás, la salud y `uninstall.sh` no cambian.

| Opción | Cómo llega el servidor web | Cuándo |
| --- | --- | --- |
| `--sin-caddy <usuario>` | Por el socket, `/run/<app>-web/http.sock`. El usuario con que corre (en Ubuntu, nginx es `www-data`) entra al grupo `<app>-web`; nadie más lo abre | La mejor: usarla siempre que se pueda |
| `--sin-caddy <puerto>` | Por `127.0.0.1:<puerto>`, que systemd pasa al socket (`<app>-web.socket`). Nunca escucha hacia afuera | El servidor web no sabe usar un socket. **Cualquier programa de la máquina puede abrirlo** y decir que viene de otra dirección, para esquivar el límite de intentos |
| `--sin-caddy no` | Vuelve a Caddy | |

El instalador recuerda la elección (`/usr/local/lib/<app>-deploy/web-server`): las veces siguientes no hace falta repetirla. Dos
instalaciones no pueden tener el mismo puerto ni la misma dirección, y si Caddy la servía, le saca su sitio recién
cuando el camino nuevo responde: si algo falla, sigue el de antes. Un proxy que corre en un contenedor no
llega al `127.0.0.1` de la máquina: tiene que usar la red de la máquina, o montar la carpeta del socket.

**Qué tiene que hacer cualquier servidor web:**

1. Dar HTTPS con un certificado que se renueve, y mandar de HTTP a HTTPS.
2. Pasar **todo** a la aplicación, conservando el `Host` que pidió el navegador. Con otro, ella contesta 421.
3. Poner en `X-Forwarded-For` la dirección de quien pide, **en lugar de** la que mande el cliente o después de ella. Si no la pone, todos cuentan
   como uno solo para el límite de intentos; si pasa la del cliente tal cual, cualquiera lo esquiva.
4. Dejar pasar cuerpos de hasta 20 MB (un poco más de margen: el que corta es la aplicación) y esperar 100 segundos una respuesta: leer una
   foto con IA puede tardar 90.
5. No comprimir, no guardar en caché ni agregar cabeceras de seguridad: las pone la aplicación, y repetidas pueden anularse entre sí.

**Ejemplo con nginx** (`/etc/nginx/sites-available/<app>`), instalado con `--sin-caddy www-data`:

```nginx
server {
  listen 80;
  server_name <subdominio>;
  return 301 https://$host$request_uri;
}
server {
  listen 443 ssl http2;
  server_name <subdominio>;
  ssl_certificate /etc/letsencrypt/live/<subdominio>/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/<subdominio>/privkey.pem;
  server_tokens off;
  access_log off;
  client_max_body_size 21m;
  location / {
    proxy_pass http://unix:/run/<app>-web/http.sock:;
    proxy_http_version 1.1;
    proxy_set_header Connection "";
    proxy_set_header Host $http_host;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_read_timeout 120s;
    gzip off;
  }
}
```

Con `--sin-caddy <puerto>` cambia solo `proxy_pass http://127.0.0.1:<puerto>;`. Después, `sudo nginx -t && sudo systemctl reload nginx`. Una
dirección que nginx no conoce la contesta con su primer sitio: no importa, la aplicación la rechaza.

**Quién es el borde** decide qué va en `X-Forwarded-For`. Mal puesto, todos comparten un solo límite de intentos: unos pocos pedidos de
cualquiera dejan a todo el local con «esperá un rato» (429).

- **nginx recibe directo de internet:** `$remote_addr`, como en el ejemplo. Nada más.
- **Hay un balanceador adelante** (del proveedor, Cloudflare, otro nginx): ahí `$remote_addr` es el balanceador. Una de estas dos, con la dirección o
  la red del balanceador y **ninguna otra** (a quien esté en ese rango se le cree):
  - que nginx averigüe quién pide, en el `server` de 443, y el resto del ejemplo igual:
    ```nginx
    set_real_ip_from <red del balanceador>;
    real_ip_header X-Forwarded-For;
    real_ip_recursive on;
    ```
  - o que lo averigüe la aplicación: `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;` en nginx, y
    `TRUSTED_PROXIES=<red del balanceador>` en `env` (varias, con coma: `10.0.0.2, 172.17.0.0/16`), y reiniciar el servicio `<app>`.
- **Caddy con un balanceador adelante:** hacen falta las dos cosas, `trusted_proxies <red del balanceador>` dentro de `reverse_proxy` y
  `TRUSTED_PROXIES` en `env`. Con una sola, todos cuentan como uno. El instalador escribe `site.caddy` sin eso: va también en el del clon.

En los tres casos con balanceador, el firewall tiene que dejar entrar a 80 y 443 solo al balanceador.

**Qué se probó de verdad** (enero de 2027, nginx 1.24 de Ubuntu, con la aplicación compilada y datos inventados, no en un servidor): ese archivo con un
certificado propio, por el socket y por el puerto: una sola vez cada cabecera, los eventos al momento y sin comprimir, una planilla de 20 MB entera y una de un byte
más rechazada por la aplicación, y el límite de intentos sin dejarse engañar por un `X-Forwarded-For` inventado. Y con un nginx
de balanceador adelante de otro nginx y de Caddy 2.6: con lo de arriba cada cliente tiene su límite, aunque invente direcciones; con `$remote_addr` solo,
o con `$proxy_add_x_forwarded_for` o `trusted_proxies` sin `TRUSTED_PROXIES`, el segundo cliente ya recibe 429. **Sin probar:** el
instalador entero con `--sin-caddy` en una máquina con systemd (sus pruebas usan programas falsos), Let's Encrypt, Traefik, paneles y el balanceador de un proveedor.

**Comprobarlo:**

```sh
curl -sI https://<subdominio>/ | grep -iE 'strict|content-sec|x-content|referrer|permissions'   # cada una, una sola vez
curl -sI http://<subdominio>/ | grep -i location                                                # a https
```

## Copias de seguridad en Google Drive

Para una aplicación que copia su base a Google Drive como Ferrebress (ADR-0048). El árbol en Drive:
`copias-de-seguridad/<app>/<ambiente>/`, con `<app>` = `APP_NAME` y `<ambiente>` = `produccion` o `pruebas`.

**Lo que da la aplicación:** `src/backend/backup/` copiado (con su `drive/`), `src/backend/backupRestore.ts` como
segunda entrada del build y `APP_RESTORE_COMMAND` en `app.conf`. La orden recibe, dentro del contenedor y con el
`env` del servidor:

| Orden | Qué hace | Sale con |
| --- | --- | --- |
| `lista` | Las copias de esta aplicación y ambiente en Drive, de la más nueva a la más vieja | 0 |
| `probar <copia>` | La baja y la comprueba aparte (suma de control, sana, sus filas, las migraciones de hoy); no toca la base en uso | 0 si sirve, 1 si no |
| `probar-archivo <archivo.db.gz>` | Lo mismo con una copia traída a mano, con su `.json` al lado | Igual |
| `bajar <copia> <carpeta>` | La baja de Drive, comprueba su `.json` y su suma de control (contra el `.json` y contra la que guardó al copiarla) y deja el `.db.gz` y el `.json` en `<carpeta>` (dentro de la carpeta de datos), 600 | 0 si quedó, 1 si no (no dejó nada) |
| `preparar <copia> <destino> <antes>` | Como `probar`, pero deja la copia comprobada en `<destino>` (dentro de la carpeta de datos), con su fila de restauración; rechaza otra aplicación u otro ambiente (por el nombre y por el `.json`) y una copia más nueva que la aplicación | 0 si quedó lista, 1 si no (no dejó nada) |
| `preparar-archivo <archivo.db.gz> <destino> <antes>` | Lo mismo con una copia traída a mano, con su `.json` al lado | Igual |

Qué copias toma cada instalación, por su `BACKUP_ENVIRONMENT` (ADR-0057 §5): producción y pruebas, solo
las suyas; preproducción, solo las de producción, y ninguna de Drive (no tiene): ahí `lista`, `probar`, `bajar` y
`preparar` dicen que se baje la copia en producción. En preproducción, `probar-archivo` y `preparar-archivo` piden
además que, con la copia descomprimida, al disco le quede el espacio libre mínimo de las copias, y si no dicen cuánto
falta.

`backup-restore.sh` no lee ninguna copia: con la orden lista, como el usuario de la aplicación y con el candado de
`switch.sh`, para el servicio, pasa la base y sus `-wal` y `-shm` a `<base>.before-<fecha UTC>`, pone la restaurada,
arranca y espera la salud. `data/secrets/` no se toca. Los archivos tampoco, salvo que la copia se haya hecho con ellos: entonces
`preparar` suma a `data/files/` los que faltan, sin pisar ninguno (ADR-0048 §17). Sus órdenes:

| Orden (`sudo <clon>/deploy/backup-restore.sh …`) | Qué hace |
| --- | --- |
| `lista` · `probar <copia>` · `probar-archivo <archivo.db.gz>` | Las de la aplicación; `probar-archivo` toma una copia que root lee (nunca un enlace ni algo dentro de la carpeta de la aplicación) |
| `bajar <copia> <carpeta>` | La aplicación la baja y la comprueba; root copia los dos archivos a `<carpeta>` (existe, no es un enlace, de root, 700, y ninguna carpeta de arriba la puede cambiar otro usuario; los archivos, 600) y los borra de la carpeta de datos |
| `--instalacion <nombre> <copia>` | Restaura una copia de Drive |
| `--instalacion <nombre> desde-archivo <archivo.db.gz>` | Restaura una copia traída (por `scp` o con `bajar`) |

Las dos que cambian la base piden `--instalacion` con el nombre de la instalación (el `APP_NAME` que dice
«Instalación:»; en preproducción, `<app>-preproduccion`): sin él u otro, frenan sin tocar nada. Así una orden pensada
para una instalación, corrida desde el clon de otra, no la pisa. Una base de antes no se borra nunca, salvo en
preproducción, que guarda una sola: cuando la restaurada responde, borra las anteriores. El candado es de root y 600.
Una orden que se corta (Ctrl-C, la conexión SSH que se pierde, `kill`) borra al terminar `data/.restore/` y lo que
dejó a medias en la carpeta de `bajar` (también el `.new`), sin cortar el cambio de la base a la mitad; y cada orden
empieza vaciando `data/.restore/`, así nada que haya quedado ahí (un enlace, una copia) se usa. `desde-archivo` y
`probar-archivo` traen la copia solo si al disco le queda lugar para el doble de lo que ocupa.

**Pasos para un proyecto nuevo en el mismo Drive (ADR-0048 §14)**, los hace el responsable:

1. En Drive, crear `copias-de-seguridad/<app>/` (y `copias-de-seguridad/` si no está).
2. Para cada ambiente, un proyecto de Google Cloud con su cliente OAuth **publicado** y el permiso `drive.file` (el
   mismo cliente del ingreso de ese ambiente). Un proyecto por aplicación y ambiente: así uno no ve lo de otro.
3. En el repositorio: lo de «Lo que da la aplicación», mergeado a `main`.
4. En el servidor, volver a correr el instalador con los mismos parámetros más `--ambiente <produccion|pruebas>`:
   deja `BACKUP_APP` y `BACKUP_ENVIRONMENT` en el Quadlet y reinicia la aplicación.
5. En la aplicación, con la cuenta del responsable: «Conectar Google Drive». La aplicación crea la carpeta
   `<ambiente>` en la raíz de Mi unidad: moverla a `copias-de-seguridad/<app>/` (no renombrarla).
6. Crear a mano `copias-de-seguridad/<app>/resguardo-<ambiente>/`, para las copias que la aplicación no puede borrar.
7. Después de la primera copia buena, probar el simulacro: `sudo <clon>/deploy/backup-restore.sh lista` y
   `sudo <clon>/deploy/backup-restore.sh probar <copia>`.

Restaurar, paso a paso: [oracle/README.md](oracle/README.md#restaurar-una-copia-de-drive); traer una copia de
producción a preproducción: [oracle/README.md](oracle/README.md#traer-una-copia-de-producción).

## Usar esta carpeta en otro proyecto

Para un agente que tiene que desplegar una aplicación nueva en la misma máquina «basándose en `deploy/` de
ferreteria». Seguir en orden; ante una duda sobre la máquina, preguntar al responsable, nunca suponer.

### 1. Lo que la aplicación tiene que dar

- **Salud:** un `GET` HTTP (por ejemplo `/api/health`) que responde 200 con un JSON cuyo campo de versión es
  **exactamente** el commit de la imagen (40 caracteres), sin depender de servicios externos.
- **Un socket:** con `LISTEN_SOCKET` definida, escucha en ese socket Unix y en ningún puerto; confía en
  `X-Forwarded-For` solo ahí ([lo que tiene que hacer](#lo-que-tiene-que-hacer-la-aplicación)).
- **Un solo lugar para el estado:** todo lo que escribe va en una carpeta (`APP_DATA_DIR`); el resto del
  contenedor es de solo lectura. Si usa SQLite, la base está ahí.
- **Configuración solo por variables de entorno**, leídas de `env` (`EnvironmentFile`); ningún secreto en la
  imagen.
- **Una imagen por commit** construida por `deploy.yml`, con `VERSION=<commit>` en el entorno y la etiqueta
  `org.opencontainers.image.revision=<commit>`; corre como un usuario sin privilegios.
- **Migraciones al arrancar**, antes de responder la salud: si fallan, la salud nunca dice el commit nuevo y
  `switch.sh` vuelve atrás.
- Sin temporizadores propios ni healthcheck de Podman.

### 2. Qué copiar y qué editar

1. Copiar `deploy/` entero, `.dockerignore` y `tools/ci/`.
2. Editar `deploy/app.conf` (cada valor tiene su comentario). `APP_NAME` no puede ser el de otra aplicación de
   la máquina.
3. Escribir `deploy/Dockerfile`, `.dockerignore` (lista de permitidos), `deploy/env.example` y
   `deploy/site.caddy` (HTTPS y el socket). Las cabeceras de `APP_SECURITY_HEADERS`, los topes de tamaño y la compresión los da la
   aplicación (ADR-0068).
4. Sin copias en Google Drive: `APP_RESTORE_COMMAND=` vacío en `app.conf`. El ambiente se dice igual: solo
   `--ambiente pruebas` sigue `main` sola ([arriba](#varias-instalaciones-en-una-máquina)). `deploy/app-setup.sh`: borrarlo si la aplicación no tiene pasos propios, o reescribir sus tres órdenes
   (`check`, antes de cambiar nada; `start`, cuando el contenedor responde y antes del despliegue automático;
   `exclusions`). `deploy/sql.sh`: dejarlo si la imagen es Node con `better-sqlite3` y
   `DB_FILE`; si no, borrarlo o reescribirlo.
5. Cambiar los ADR citados en los comentarios por los del proyecto nuevo, o borrar las citas.
6. Agregar a `pnpm checks` (o lo que use el proyecto) el `shellcheck -x` de `deploy/` y `tools/ci/` y las pruebas
   `deploy/*_test.sh`, `tools/ci/changes.test.mjs` y `tools/ci/image-sha.test.mjs` (`tools/checks/deploy.mjs` lo hace
   acá).

### 3. Workflows

- **Copiar `deploy.yml` e `imagen.yml` tal cual.** `deploy.yml` necesita que la revisión se llame «Revisión»
  (o cambiar `workflows:`); los dos usan `ubuntu-24.04-arm` (la máquina es ARM64).
- **De la revisión, copiar el trabajo `cambios`** de `revision.yml` (y el `if` de cada trabajo pesado), sin
  `paths-ignore`: así un cambio de solo documentación no corre pruebas ni build; el trabajo final `revisar`,
  que dice si la revisión pasó, y el trabajo `imagen`, que llama a `imagen.yml` solo en un push a `main`.
  `tools/ci/changes.mjs` tiene en `codeDirs` las carpetas de código; ajustarlas si el proyecto tiene otra
  estructura.
- Acciones de terceros siempre fijadas por el SHA de su commit, con la versión en un comentario; las imágenes de
  contenedor, por su digest.
- Cada workflow declara sus permisos (`permissions:` arriba, lo mínimo) y cada `actions/checkout` que no empuja
  lleva `persist-credentials: false`. Un trabajo que corre código de la rama (dependencias, build, pruebas)
  nunca tiene permiso de escritura: lo que haya que publicar o empujar pasa como artefacto a otro trabajo, sin
  código de la rama, que es el único con ese permiso (ADR-0041 §1).

### 4. Ajustes de GitHub

- **Ambiente `produccion`** limitado a `main`, con el responsable como revisor obligatorio y sus dos secretos
  ([paso a paso](oracle/README.md#pasar-una-versión-a-producción)).
- **Ambiente `pruebas`** limitado a la rama `main`, con los secretos `DEPLOY_NTFY_TOPIC` y `DEPLOY_URL`
  (paso a paso: [oracle/README.md](oracle/README.md#4-conectar-github-con-el-servidor-a5)).
- **Paquete público** en GHCR después de la primera publicación (paso a paso:
  [oracle/README.md](oracle/README.md#1-preparar-una-sola-vez)).
- *Secret scanning* y *push protection* activados (repositorio público).
- **Token de los workflows, solo lectura por defecto:** *Settings* → *Actions* → *General* → *Workflow
  permissions* → *Read repository contents and packages permissions*. Cada workflow pide lo que necesita.

### 5. Orden de la primera vez

1. Lo de los puntos 1 a 3, mergeado a `main`.
2. Esperar que «Despliegue» publique la primera imagen; dejar público el paquete.
3. Revisar las convenciones de la máquina (lista de abajo). Si Caddy ya sirve otros sitios en uso, avisar al
   responsable que la primera instalación reinicia Caddy una vez ([por qué](#el-grupo-nuevo-y-el-reinicio-de-caddy))
   y elegir con él el momento.
4. Instalar ([oracle/README.md](oracle/README.md#3-instalar)): si da «Listo», probar también las otras
   aplicaciones de la máquina.
5. Conectar GitHub con el servidor (ambiente y secretos) y volver a correr «Despliegue».
6. Cargar los secretos propios de la aplicación, nunca por un chat ni por un agente. En `env`, desde la terminal del
   responsable, lo que decide quién entra (el ancla, el cliente de ingreso); los demás, como los ofrezca la
   aplicación (en Ferrebress, desde Administración en `data/secrets/`, ADR-0049).

### 6. Antes de instalar: convenciones de la máquina

Cada punto se pregunta al responsable o se lee en la máquina con comandos de solo lectura; **nunca se supone**.
Si uno no lo cubre el instalador, se frena y se resuelve antes de correrlo.

- [ ] **El servidor web:** ¿es Caddy? Si es otro, o la máquina recomienda otro, va `--sin-caddy`
      ([arriba](#con-otro-servidor-web)) y los dos puntos que siguen no cuentan.
- [ ] **Caddy:** ¿se puede tocar el Caddyfile principal, o hay una carpeta de sitios que él importa (por ejemplo
      `import <carpeta de sitios>/*.caddy`)? En ese caso va `--caddy-sites-dir <carpeta de sitios>`.
- [ ] **`default_bind` de Caddy:** en qué dirección escucha (`caddy adapt --config <Caddyfile> | grep listen`).
      El instalador verifica ahí solo, pero conviene saberlo.
- [ ] **Firewall:** ¿`ufw` activo (`sudo ufw status`) o `iptables` directo? El instalador de Oracle usa el que
      haya.
- [ ] **Archivos que no se tocan:** los que lo dicen en su encabezado y las reglas escritas en la máquina (un
      `README` en `/etc/caddy`, en la carpeta de sitios o en la carpeta de administración).
- [ ] **Tabla de puertos:** la aplicación no usa puerto. Si la máquina tiene una tabla, anotarla ahí con su
      socket (`/run/<app>-web/http.sock`) en vez de un puerto.
- [ ] **El usuario de Caddy** y si corre como root: `ps -o user= -p $(systemctl show -p MainPID --value caddy)`.
      Con un usuario propio, la primera instalación lo suma al grupo `<app>-web` y reinicia Caddy una vez.
- [ ] **Motor de contenedores de las otras aplicaciones** (Docker, Podman) y sus usuarios y rangos de
      `/etc/subuid`: esta carpeta usa Podman sin root y convive sin tocarlos.
- [ ] **Dónde viven los clones** de los repositorios (una carpeta común, la del administrador…).
- [ ] **Nombre:** que `APP_NAME` no sea un usuario ni un sitio que ya exista (`id <nombre>`).

### Pruebas

`bash deploy/<x>_test.sh` corre cada suite dos veces: con `app.conf` como está y con una copia para otra
aplicación (`tienda`: otro nombre, uid de la imagen, ruta y campo de salud, base, cabeceras y orden de restauración; `test-kit.sh`).
Usan programas falsos (`podman`, `systemctl`, `caddy`, `curl`, `git`, `cosign`, `runuser`, `ps`, `getent`,
`groupadd`, `usermod`, `systemd-tmpfiles`) y una base SQLite real; no tocan la máquina. Las de `backup-restore.sh`
usan además el `flock` de la máquina; la orden de la aplicación la prueban las del backend, contra un Drive inventado. Pasan como root y como
un usuario sin privilegios (así las corre GitHub):
`sudo setpriv --reuid=nobody --regid=nogroup --clear-groups env HOME=/tmp TMPDIR=/tmp bash deploy/<x>_test.sh`
desde una copia del repositorio que ese usuario pueda leer.
Las de `build-here.sh` usan `git` y `switch.sh` de verdad, con un repositorio inventado en lugar de GitHub.
Las de `several_test.sh` corren el instalador, `switch.sh` y `uninstall.sh` enteros de dos clones en una máquina inventada.
Lo que solo se comprueba instalando de verdad: Podman, systemd, Caddy, el firewall, GHCR, Sigstore y ntfy.

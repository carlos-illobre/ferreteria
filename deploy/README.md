# deploy/

Todo lo del despliegue de Ferrebress (ADR-0032 §1), escrito para que sirva de base a otras aplicaciones en la
misma máquina: lo genérico toma de [`app.conf`](app.conf) todo lo propio de la aplicación. Lo común a cualquier
Ubuntu vive acá; lo de un proveedor, en `deploy/<proveedor>/` con su README (hoy solo
[oracle](oracle/README.md), la guía de instalación y operación para el responsable y para agentes). Sumar un
proveedor es sumar una carpeta cuyo `install.sh` hace lo propio de ese proveedor y después corre
`install-common.sh` con los mismos parámetros.

**Repositorio público:** acá nunca se escribe un secreto ni nada que identifique la máquina (IP, nombres de
host, dominio, carpetas, usuarios de administración, otras aplicaciones o sus puertos). Todo eso se pasa al
instalar o vive en el servidor (`env`). Los comentarios citan ADR de este repositorio (`docs/adr/`).

## Archivos: genérico y propio de la aplicación

**Genérico:** se copia tal cual a otro proyecto. **Propio:** se escribe para cada aplicación.

| Archivo | Qué es | |
| --- | --- | --- |
| `app.conf` | Lo propio de la aplicación que leen todos los scripts, un comentario por valor ([abajo](#appconf)) | Propio |
| `Dockerfile` | La imagen, construida en GitHub para ARM64 y publicada en GHCR con el commit y como `:main` (ADR-0041 §6); el commit va también en la etiqueta `org.opencontainers.image.revision`; la imagen final no trae con qué instalar programas (npm, corepack, yarn, apk) | Propio |
| `../.dockerignore` | Lo único que entra al build (lista de permitidos); también decide qué cambios construyen imagen | Propio |
| `env.example` | Los nombres de la configuración y los secretos, nunca sus valores; todos llegan al contenedor (el tema de ntfy no va acá) | Propio |
| `site.caddy` | El bloque del sitio para el Caddy compartido: HTTPS, cabeceras de seguridad y CSP, compresión, topes de tamaño por ruta y tipo (ADR-0043 §3; una prueba del backend los compara con las rutas que reciben archivos); `@DOMAIN@` y `@PORT@` se completan al instalar | Propio |
| `app-setup.sh` | Opcional: los pasos propios de la instalación y sus opciones (Ferrebress: `--email`, el primer correo autorizado) y lo que nunca sale del servidor en una mudanza (las fotos de documentos, ADR-0026 §2) | Propio |
| `sql.sh` | Una sentencia SQL sobre la base, dentro del contenedor, con parámetros (ADR-0032 §8) | Genérico para una imagen Node con `better-sqlite3` y `DB_FILE`; si no, se reescribe o se borra |
| `install-common.sh` | Instalar, restaurar o poner al día, idempotente: paquetes y cosign, usuario, Quadlet, `env` y el tema, imagen firmada, despliegue automático, `app-setup.sh`, sitio de Caddy, verificación. Root no escribe nada dentro de la carpeta del usuario: lo hace como ese usuario | Genérico |
| `install-caddy.sh` | Lo usa el anterior: suma el sitio al Caddy compartido sin reemplazar su configuración y verifica HTTPS, salud y cabeceras | Genérico |
| `app-user.sh` | Lo usan los scripts: lee `app.conf`, el usuario de la aplicación, la carpeta de root del despliegue, `as_app` y `write_as_app`, las plantillas (`render`) y la revisión de `app.conf` | Genérico |
| `app.container` | Plantilla del contenedor como Quadlet de Podman (ADR-0045): topes, protecciones, registros | Genérico |
| `listen.service`, `deploy.service` | Plantillas de las dos unidades de systemd del usuario: la que escucha el aviso y la que despliega | Genérico |
| `switch.sh` | El despliegue (ADR-0032 §5): la imagen `:main`, o `sudo deploy/switch.sh <commit>` para volver atrás; solo una imagen firmada | Genérico |
| `signature.sh` | La firma de la imagen (ADR-0041 §6): instala cosign fijado por su SHA-256 y comprueba que la imagen la firmó `deploy.yml` en `main` para ese commit | Genérico |
| `ntfy-listen.sh` | Escucha el tema secreto de ntfy con una conexión saliente y arranca el despliegue (ADR-0032 §4) | Genérico |
| `data-copy.sh` | Exporta e importa los datos para mudar de máquina | Genérico |
| `oracle/install.sh`, `oracle/firewall.sh` | Lo propio de Oracle (abre 80 y 443 en el firewall de su imagen, ufw o iptables) y después `install-common.sh` | Genérico para Oracle |
| `test-kit.sh`, `*_test.sh` | Las pruebas (`pnpm checks`), cada una para esta aplicación y para otra inventada | Genérico |
| `../.github/workflows/deploy.yml` | «Despliegue»: construye, publica, firma, avisa y espera la salud; lee `app.conf` | Genérico |
| `../.github/workflows/revision.yml` (trabajo `cambios`), `../tools/ci/` | Decide qué corre un cambio: `changes.mjs` (documentación o código; si cambió la imagen), `docs-only.sh`, `main-image-commit.sh` (el commit de `:main`, solo si está firmada); `url-dependencies.mjs` audita las dependencias instaladas desde una dirección | Genérico; las carpetas de código de `changes.mjs` se ajustan si el proyecto tiene otra estructura |

## app.conf

Bash con asignaciones solas; cada valor tiene su comentario en el archivo. `install-common.sh` revisa la forma de
cada uno antes de cambiar nada, y el servidor guarda una copia de root en `/usr/local/lib/<APP_NAME>-deploy/`.

| Clave | Para qué |
| --- | --- |
| `APP_NAME` | Un solo nombre para todo: usuario de Linux, contenedor, servicios `<nombre>.service`, `<nombre>-listen.service` y `<nombre>-deploy.service`, sitio `<nombre>.caddy` y carpetas de estado |
| `APP_INTERNAL_PORT` | El puerto en que escucha la aplicación dentro del contenedor |
| `APP_HEALTH_PATH`, `APP_VERSION_FIELD` | La ruta de salud y el campo del JSON que dice el commit exacto |
| `APP_DATA_DIR` | La carpeta del contenedor con todo el estado; se monta `~<nombre>/data` |
| `APP_IMAGE_UID` | El uid con que corre la imagen, mapeado al usuario de la aplicación |
| `APP_DB_FILE` | La base SQLite dentro de `data/`, que se copia antes de cada cambio de versión; vacío si no hay base (no hay copia) |
| `APP_MEMORY`, `APP_CPUS` | Los topes del contenedor |
| `APP_MAX_IMAGE_BYTES` | Lo más que puede ocupar la imagen (`deploy.yml` falla si se pasa) |
| `APP_SECURITY_HEADERS` | Las cabeceras que la instalación exige en la salud a través de Caddy |

La imagen no se configura: es siempre `ghcr.io/<dueño>/<repositorio>` (en minúsculas) del repositorio de GitHub
del que viene el clon del servidor, el mismo que publica `deploy.yml`.

## Qué queda en el servidor

Con `<app>` = `APP_NAME`:

- Usuario `<app>`: de sistema, sin contraseña, sin SSH, sin shell, `linger` activado. Su carpeta (700) tiene
  `data/` (todo el estado, la única montada en el contenedor; carpeta 700, archivos 600), `backups/` (las copias
  de la base, 700, fuera del contenedor), `env` (600, lo recibe el contenedor), `ntfy-topic` (el tema, 600, no lo
  recibe) y su Quadlet en `~/.config/containers/systemd/<app>.container`. Todo lo de esa carpeta lo escribe el
  usuario, nunca root: el usuario podría cambiar cualquier ruta por un enlace a un archivo del sistema.
- Servicio `<app>.service` de ese usuario, generado por Quadlet; publicado solo en `127.0.0.1:<puerto>`.
- El sitio `<app>.caddy`: junto al Caddyfile principal más una línea `import` agregada al final, o, con
  `--caddy-sites-dir`, en una carpeta de sitios que el Caddyfile principal ya importa, que entonces no se toca
  (se comprueba con `caddy adapt`). Dónde quedó: `/usr/local/lib/<app>-deploy/caddy-site`, que reusa la próxima
  instalación.
- El despliegue automático: `/usr/local/lib/<app>-deploy/` (de root, 755, fuera de la carpeta del usuario) con
  las copias de `switch.sh`, `signature.sh`, `ntfy-listen.sh` y `app.conf`; `~<app>/.config/systemd/user/` con
  `<app>-listen.service` y `<app>-deploy.service`, las dos activadas, y, si la máquina permite espacios de
  nombres de usuario, `<app>-listen.service.d/sandbox.conf`. Estado en `~<app>/.local/state/`
  (`<app>-listen/last-id`, `<app>-deploy/`).
- `cosign` en `/usr/local/bin/`, la versión fijada en `signature.sh` y comprobada por su SHA-256.
- Un agregado de systemd solo para ese usuario, `/etc/systemd/system/user@<uid>.service.d/<app>.conf`, para que
  valgan los topes de CPU y memoria.
- Comandos como ese usuario desde una sesión de administración: `sudo runuser -u <app> -- env -C /home/<app>
  XDG_RUNTIME_DIR=/run/user/$(id -u <app>) <comando>` (lo que hace `as_app`).

## Reglas de estos scripts

- Bash, `set -euo pipefail`, idempotentes, no interactivos; pasan `shellcheck -x`.
- Solo agregan: nunca reemplazan la configuración principal de Caddy, ni vacían reglas del firewall, ni tocan
  otros usuarios, contenedores o servicios. El Caddyfile principal recibe como mucho una línea `import` (ninguna
  con `--caddy-sites-dir`), y todo archivo tocado vuelve atrás si `caddy validate` falla.
- Ningún nombre de la aplicación escrito en un script genérico: sale de `app.conf`.
- Mensajes al responsable en castellano; comentarios en inglés, solo el porqué, con el ADR que siguen.
- Nada corre por reloj (RNF-28): el healthcheck de Podman está apagado (`--no-healthcheck`); systemd reinicia el
  contenedor solo cuando falla.

## Despliegue automático (ADR-0032 §4–5, ADR-0041 §2 y §4)

1. `.github/workflows/deploy.yml`, cuando la revisión de `main` termina bien: el trabajo `imagen` compara el
   commit con el de la imagen publicada `:main` (`tools/ci/main-image-commit.sh`, `tools/ci/changes.mjs`). Solo
   si cambió un archivo de la imagen (según `.dockerignore`, más `deploy/Dockerfile`, `.dockerignore` y
   `deploy.yml`) construye, publica `ghcr.io/<dueño>/<repositorio>:<commit>`, la firma con cosign sin claves
   (`cosign sign -a commit=<commit>`: un certificado de un solo uso de Sigstore para la identidad de
   `deploy.yml` en `refs/heads/main`, con el permiso `id-token: write` y ningún secreto), comprueba la firma como
   el servidor y recién entonces mueve `:main` al mismo digest;
   después el trabajo `servidor` (ambiente `pruebas`) manda un mensaje **vacío** a
   `https://ntfy.sh/<DEPLOY_NTFY_TOPIC>` y espera hasta 10 minutos que `<DEPLOY_URL><APP_HEALTH_PATH>` informe
   exactamente el commit. Los dos son secretos del ambiente, así que los registros públicos los tapan; sin ellos
   solo deja un aviso. Un merge que no cambia ningún archivo de la imagen no construye ni avisa: el resumen de
   la corrida dice en qué commit sigue el servidor. El commit de `:main` cuenta solo si su firma es de
   `deploy.yml` en `main` para ese commit; si no, construye.
2. `ntfy-listen.sh` mantiene `GET https://ntfy.sh/<tema>/json?since=<último id o 12h>`, con la dirección
   pasada a `curl` por su entrada (`-K -`), nunca en sus argumentos, que cualquier usuario de la máquina lee. De
   cada línea (como
   mucho 4 KiB; las más largas se descartan enteras) lee solo `id` (anclado al principio) y `event`; por cada
   `message` corre `systemctl --user start --no-block <app>-deploy.service` y guarda el id. Termina si no llegan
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
   `Image=<imagen>@<digest>`, reinicia y espera hasta 2 minutos exactamente el commit; si no llega, vuelven el
   `Image=` anterior y la copia de la base, y falla. Al final borra todas las imágenes menos la actual y la
   anterior. Con un commit (`sudo deploy/switch.sh <commit>`): la imagen de ese commit, también firmada; nada si
   la salud ya lo informa.

Las copias instaladas de `switch.sh`, `signature.sh`, `ntfy-listen.sh` y `app.conf`, las unidades, cosign y el
sitio de Caddy cambian en el servidor solo cuando se vuelve a correr el instalador, nunca con un despliegue.

El tema vive en `~<app>/ntfy-topic` (600), no en `env`, así el contenedor no lo recibe: 64 caracteres
hexadecimales de `openssl`, nunca mostrados por los scripts (si una instalación anterior lo dejó en `env`, el
instalador lo pasa a su archivo). En GitHub es el secreto `DEPLOY_NTFY_TOPIC`. ntfy decide solo cuándo se entera
el servidor de una versión, nunca qué despliega.

## Usar esta carpeta en otro proyecto

Para un agente que tiene que desplegar una aplicación nueva en la misma máquina «basándose en `deploy/` de
ferreteria». Seguir en orden; ante una duda sobre la máquina, preguntar al responsable, nunca suponer.

### 1. Lo que la aplicación tiene que dar

- **Salud:** un `GET` HTTP (por ejemplo `/api/health`) que responde 200 con un JSON cuyo campo de versión es
  **exactamente** el commit de la imagen (40 caracteres), sin depender de servicios externos.
- **Un puerto:** escucha en un solo puerto dentro del contenedor, en `0.0.0.0`.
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
   `deploy/site.caddy` (cabeceras y CSP de esa aplicación; que coincidan con `APP_SECURITY_HEADERS`; los topes
   de tamaño, solo en las rutas que reciben archivos, con una prueba que los compare con ellas).
4. `deploy/app-setup.sh`: borrarlo si la aplicación no tiene pasos propios, o reescribir sus tres órdenes
   (`check`, `start`, `exclusions`). `deploy/sql.sh`: dejarlo si la imagen es Node con `better-sqlite3` y
   `DB_FILE`; si no, borrarlo o reescribirlo.
5. Cambiar los ADR citados en los comentarios por los del proyecto nuevo, o borrar las citas.
6. Agregar a `pnpm checks` (o lo que use el proyecto) el `shellcheck -x` de `deploy/` y `tools/ci/` y las pruebas
   `deploy/*_test.sh` y `tools/ci/changes.test.mjs` (`tools/checks/deploy.mjs` lo hace acá).

### 3. Workflows

- **Copiar `deploy.yml` tal cual.** Necesita que la revisión se llame «Revisión» (o cambiar `workflows:`), y
  usa `ubuntu-24.04-arm` (la máquina es ARM64).
- **De la revisión, copiar el trabajo `cambios`** de `revision.yml` (y el `if` de cada paso pesado con
  `COMPLETA`), sin `paths-ignore`: así un cambio de solo documentación no corre pruebas ni construye.
  `tools/ci/changes.mjs` tiene en `codeDirs` las carpetas de código; ajustarlas si el proyecto tiene otra
  estructura.
- Acciones de terceros siempre fijadas por el SHA de su commit, con la versión en un comentario; las imágenes de
  contenedor, por su digest.
- Cada workflow declara sus permisos (`permissions:` arriba, lo mínimo) y cada `actions/checkout` que no empuja
  lleva `persist-credentials: false`. Un trabajo que corre código de la rama (dependencias, build, pruebas)
  nunca tiene permiso de escritura: lo que haya que publicar o empujar pasa como artefacto a otro trabajo, sin
  código de la rama, que es el único con ese permiso (ADR-0041 §1).

### 4. Ajustes de GitHub

- **Ambiente `pruebas`** limitado a la rama `main`, con los secretos `DEPLOY_NTFY_TOPIC` y `DEPLOY_URL`
  (paso a paso: [oracle/README.md](oracle/README.md#4-conectar-github-con-el-servidor-a5)).
- **Paquete público** en GHCR después de la primera publicación (paso a paso:
  [oracle/README.md](oracle/README.md#1-preparar-una-sola-vez)).
- *Secret scanning* y *push protection* activados (repositorio público).
- **Token de los workflows, solo lectura por defecto:** *Settings* → *Actions* → *General* → *Workflow
  permissions* → *Read repository contents and packages permissions*. Cada workflow pide lo que necesita.
- **`main` protegida** (*Settings* → *Rules* → *Rulesets* → *New branch ruleset*, rama `main`: *Require a pull
  request before merging*): así ningún token, tampoco el de un workflow, empuja directo a `main`, que es lo único
  que `deploy.yml` firma.

### 5. Orden de la primera vez

1. Lo de los puntos 1 a 3, mergeado a `main`.
2. Esperar que «Despliegue» publique la primera imagen; dejar público el paquete.
3. Revisar las convenciones de la máquina (lista de abajo) y elegir el puerto libre.
4. Instalar ([oracle/README.md](oracle/README.md#3-instalar)): si da «Listo», probar también las otras
   aplicaciones de la máquina.
5. Conectar GitHub con el servidor (ambiente y secretos) y volver a correr «Despliegue».
6. Cargar los secretos propios de la aplicación en `env`, siempre desde la terminal del responsable.

### 6. Antes de instalar: convenciones de la máquina

Cada punto se pregunta al responsable o se lee en la máquina con comandos de solo lectura; **nunca se supone**.
Si uno no lo cubre el instalador, se frena y se resuelve antes de correrlo.

- [ ] **Caddy:** ¿se puede tocar el Caddyfile principal, o hay una carpeta de sitios que él importa (por ejemplo
      `import <carpeta de sitios>/*.caddy`)? En ese caso va `--caddy-sites-dir <carpeta de sitios>`.
- [ ] **`default_bind` de Caddy:** en qué dirección escucha (`caddy adapt --config <Caddyfile> | grep listen`).
      El instalador verifica ahí solo, pero conviene saberlo.
- [ ] **Firewall:** ¿`ufw` activo (`sudo ufw status`) o `iptables` directo? El instalador de Oracle usa el que
      haya.
- [ ] **Archivos que no se tocan:** los que lo dicen en su encabezado y las reglas escritas en la máquina (un
      `README` en `/etc/caddy`, en la carpeta de sitios o en la carpeta de administración).
- [ ] **Tabla de puertos:** si la máquina tiene una, elegir ahí un puerto libre (`sudo ss -ltn`) y anotarlo.
- [ ] **Motor de contenedores de las otras aplicaciones** (Docker, Podman) y sus usuarios y rangos de
      `/etc/subuid`: esta carpeta usa Podman sin root y convive sin tocarlos.
- [ ] **Dónde viven los clones** de los repositorios (una carpeta común, la del administrador…).
- [ ] **Nombre:** que `APP_NAME` no sea un usuario ni un sitio que ya exista (`id <nombre>`).

### Pruebas

`bash deploy/<x>_test.sh` corre cada suite dos veces: con `app.conf` como está y con una copia para otra
aplicación (`tienda`: otro nombre, puerto interno, ruta y campo de salud, base y cabeceras; `test-kit.sh`). Usan
programas falsos (`podman`, `systemctl`, `caddy`, `curl`, `git`, `cosign`, `runuser`) y una base SQLite real; no
tocan la máquina.
Lo que solo se comprueba instalando de verdad: Podman, systemd, Caddy, el firewall, GHCR, Sigstore y ntfy.

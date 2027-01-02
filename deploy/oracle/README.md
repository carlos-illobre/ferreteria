# Ferrebress en la VPS de Oracle

La guía completa para instalar, conectar y operar Ferrebress en una VPS Ampere A1 de Oracle con Ubuntu 24.04,
compartida con otras aplicaciones detrás de un Caddy compartido (ADR-0032, ADR-0043, ADR-0045). Está escrita
para el responsable, sin conocimientos de servidores, y para el agente que lo ayude. Qué es cada archivo y cómo
usar esta carpeta en otro proyecto: [deploy/README.md](../README.md). Otra aplicación hecha con esta carpeta usa
esta misma guía con su `APP_NAME` de `deploy/app.conf` donde acá dice `ferrebress`.

Nada de la máquina se escribe en el repositorio. En los comandos se reemplaza:

| Marca | Qué es |
| --- | --- |
| `<subdominio>` | El nombre completo del sitio, por ejemplo `mi-negocio.duckdns.org` |
| `<correo>` | El correo de la cuenta de Google personal del dueño: el primero autorizado a entrar y el que conserva los roles fijos (`OWNER_EMAIL`) |
| `<carpeta de sitios>` | La carpeta de sitios que importa el Caddyfile principal, si la máquina la usa |
| `<ambiente>` | `pruebas` o `produccion`: qué instalación es y de cuál son sus copias en Google Drive (ADR-0048 §2). Una instalación nunca cambia de ambiente. Producción al lado de pruebas: [Producción en el servidor de pruebas](#producción-en-el-servidor-de-pruebas). La tercera, `preproduccion`, tiene su propia sección ([Preproducción](#preproducción)) |
| `<copia>` | El nombre de una copia de Drive, copiado de lo que muestra `backup-restore.sh lista` |
| `<usuario admin>`, `<host>` | El usuario con el que entrás por SSH y la dirección de la máquina |
| `<dueño>/<repositorio>` | El repositorio en GitHub, tal como aparece en su dirección |
| `<clon>` | La carpeta donde está el clon del repositorio en la máquina |
| `<subdominio de producción>`, `<clon de producción>` | Los de producción cuando comparte la máquina con pruebas |
| `<subdominio de preproducción>`, `<clon de preproducción>` | Los de la instalación de preproducción: su sitio y su propio clon ([Preproducción](#preproducción)) |
| `<carpeta>` | Una carpeta tuya en la máquina, de root y cerrada (700), para pasar archivos de una instalación a otra |

Un identificador (un commit, el tema, el ID de cliente, un token) **se copia siempre de donde sale**, nunca se
completa ni se escribe a mano: una letra cambiada da un error que no explica nada.

## Tu terminal por SSH

Varios pasos los hacés **vos**, en tu propia terminal, porque muestran o cargan secretos
([por qué](#por-qué-los-secretos-nunca-pasan-por-un-chat-ni-por-un-agente)).

1. Abrí la terminal: en Mac, *Terminal* (Cmd+Espacio, escribí «Terminal»); en Linux, *Terminal*; en Windows,
   *PowerShell* (menú Inicio, escribí «PowerShell»).
2. Escribí `ssh <usuario admin>@<host>` y Enter. Si pide la clave o el segundo factor, dalos.
3. Para pegar: Cmd+V en Mac, Ctrl+Shift+V en Linux, clic derecho en PowerShell.
4. Al terminar: `clear` (borra la pantalla) y `exit` (cierra la conexión).
5. `env` se edita siempre así, con el usuario de la instalación (`ferrebress`, o `ferrebress-preproduccion` en
   [preproducción](#preproducción)):
   ```sh
   SUDO_EDITOR='vim -i NONE -n' sudoedit -u ferrebress /home/ferrebress/env
   ```
   `sudoedit` abre una copia con vim **como vos** y la guarda como el usuario `ferrebress`; nunca `sudo vim`, que
   hace escribir a root y puede escribir en otro lado si alguien cambió `env` por un enlace. `-i NONE` hace que vim
   no guarde en tu carpeta (`~/.viminfo`) lo que se borra ni lo que se escribe; `-n`, que no deje una copia de
   trabajo (*swap*) en `/var/tmp` si se corta la conexión (lo que no se guardó se pierde y se escribe de nuevo).
   Sin los dos, un valor borrado o a medio escribir queda copiado fuera de la carpeta del usuario `ferrebress`.

**Una sola vez, si ya editaste `env` con vim sin `-i NONE -n`** (con `SUDO_EDITOR=vim` o `sudo vim`): cerrá todos
los vim que tengas abiertos y, en tu terminal, como tu usuario:

```sh
rm -f ~/.viminfo
find /var/tmp -maxdepth 1 -user "$USER" \( -name '.env.*.sw?' -o -name 'env.????????' \) -print -delete
sudo rm -f /root/.viminfo
```

El primero borra el historial de vim de tu usuario, donde puede estar un valor de `env` que borraste. El segundo
borra las copias de `env` que `sudoedit` o vim dejaron en `/var/tmp` al cortarse una conexión, y muestra solo sus
nombres. El tercero hace lo mismo con el historial de root, por si alguna vez se usó `sudo vim`. Ninguno muestra
lo que tiene `env`. Si un token estuvo en `env` y lo borraste con vim, revocalo igual en GitHub
([A7](#6-token-de-github-para-pedir-el-lector-nuevo-a7)).

## 1. Preparar (una sola vez)

> **Elegí el nombre definitivo antes de usar la aplicación.** Las huellas registradas son de ese nombre y no se mudan: con otro, cada persona registra
> otra vez la suya y cada empleado vincula otra vez su celular, en persona; los enlaces de recibos ya mandados dejan de abrir (ADR-0063 §7).

1. **Subdominio** (ADR-0032 §7): en duckdns.org, entrar, crear el subdominio y poner la IP pública reservada de
   la VPS. No hace falta el actualizador de DuckDNS: la IP no cambia.
2. **Red de Oracle:** en la consola de Oracle, la *security list* (o el NSG) de la VCN de la VPS deja entrar TCP
   80 y 443 desde `0.0.0.0/0`. Si otra aplicación de la máquina ya tiene HTTPS, ya están.
3. **Paquete público en GHCR** (A4), después de que «Despliegue» publicó la primera imagen: en GitHub, en el
   repositorio, *Packages* (columna derecha) → el paquete → *Package settings* → *Change visibility* →
   *Public*. Se comprueba con el comando de [Esperar la imagen](#2-esperar-la-imagen): da `200`.
4. **Sin puerto:** Ferrebress no usa ningún puerto de la máquina; Caddy le habla por un socket
   ([deploy/README.md](../README.md#cómo-se-conecta-caddy-con-cada-aplicación-socket)). Si la máquina tiene una
   tabla de puertos, anotala ahí con su socket, `/run/ferrebress-web/http.sock`.
5. **Convenciones de la máquina:** recorrer la lista de
   [deploy/README.md](../README.md#6-antes-de-instalar-convenciones-de-la-máquina) (si el Caddyfile se toca o
   hay carpeta de sitios, `default_bind`, ufw o iptables, archivos que no se tocan, tabla de puertos, motor de
   las otras aplicaciones, dónde viven los clones, el usuario de Caddy). Cambian qué parámetros se pasan.
6. **El clon**, en la carpeta donde viven los clones de la máquina:
   `git clone https://github.com/<dueño>/<repositorio>.git <clon>`.

## 2. Esperar la imagen

El instalador baja la imagen de GHCR. Justo después de un merge **todavía no está**: la publica el workflow
«Despliegue» cuando termina la revisión de `main` (unos minutos). Instalar antes falla con «No pude bajar …:
esperá que termine el workflow «Despliegue»…» sin haber tocado Caddy. Un merge que cambia solo documentación no
construye imagen, así que lo que hay que mirar es la etiqueta `:main` (la que usa el instalador), no el último
commit.

Este comando, desde cualquier terminal y sin sesión, responde `200` si `:main` existe y es pública, y `404` si
todavía no:

```sh
repo=<dueño>/<repositorio>    # en minúsculas
token=$(curl -s "https://ghcr.io/token?scope=repository:$repo:pull" | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')
curl -sI -o /dev/null -w '%{http_code}\n' -H "Authorization: Bearer $token" \
  -H 'Accept: application/vnd.oci.image.index.v1+json, application/vnd.oci.image.manifest.v1+json, application/vnd.docker.distribution.manifest.v2+json, application/vnd.docker.distribution.manifest.list.v2+json' \
  "https://ghcr.io/v2/$repo/manifests/main"
```

Para un commit (por ejemplo antes de `switch.sh --instalacion <nombre> <commit>` o `--commit`), cambiar `main` por el commit completo.
Con `401` o sin token, el paquete todavía es privado (Preparar, paso 3). También se ve en GitHub: *Actions* →
«Despliegue», la corrida del merge en verde.

## 3. Instalar

Por SSH, con tu usuario administrador, cuando [la imagen está](#2-esperar-la-imagen):

```sh
git -C <clon> pull
sudo <clon>/deploy/oracle/install.sh --domain <subdominio> --email <correo> --email-again <correo> \
  --ambiente <ambiente> --caddy-sites-dir <carpeta de sitios>
```

`--ambiente` prende las copias de seguridad en Google Drive: deja en el Quadlet (no en `env`) el nombre de la
aplicación y el ambiente (`BACKUP_APP`, `BACKUP_ENVIRONMENT`), así editar `env` nunca cambia el ambiente. Sin él,
Administración dice que las copias no están configuradas. Si la instalación ya tiene otro ambiente, el instalador
frena: las copias de producción y las de pruebas nunca se mezclan.

Con Ferrebress ya instalada en la máquina, el comando tiene que decir que es esa instalación: su `--ambiente` y su
`--domain`. Sin `--ambiente`, o con otro dominio, frena antes de cambiar nada y dice qué falta: así un clon equivocado
(o el de preproducción sin su `deploy/ambiente`) nunca cambia producción. Un clon instala una sola instalación: el
instalador anota en la carpeta de root qué clon instaló cada una, y frena si se usa ese clon para otra.

El correo va **dos veces, escrito a mano cada vez** (no copiado de una a la otra): si no son iguales, o si
Ferrebress no lo tomaría como correo, el instalador frena antes de cambiar nada. Después va también en
`OWNER_EMAIL` ([A6, paso 7](#5-ingreso-con-google-a6)).

No lleva `--port`: Caddy llega a Ferrebress por su socket, y el instalador frena si se lo pasa. Sin carpeta
de sitios (el Caddyfile principal se puede tocar), sin `--caddy-sites-dir`. Otras opciones, para
casos raros: `--commit <commit>` (una imagen que no es `:main`, solo en la primera instalación: con una versión ya
instalada frena y manda a [`switch.sh`](#volver-atrás), que copia la base y vuelve atrás si no arranca) y
`--caddyfile <ruta>` (otro Caddyfile que `/etc/caddy/Caddyfile`); `--sin-caddy …`, si el servidor web es otro
([deploy/README.md](../README.md#con-otro-servidor-web)).

Es la instalación, la restauración y la puesta al día: correrlo de nuevo con los mismos parámetros repara sin
perder nada (la base, las fotos y los valores de `env` no se tocan).

### Qué hace

1. **Firewall** (`firewall.sh`), recién cuando pasaron las revisiones del paso 2: abre 80 y 443 si están cerrados. Con `ufw` activo usa `ufw allow`; si no,
   inserta cada regla antes del `REJECT` de la imagen de Oracle, en vivo y en `/etc/iptables/rules.v4` (guarda
   `rules.v4.before-ferrebress`). No borra ni reordena ninguna regla.
2. **Revisa** que todo esté (sudo, `app.conf`, parámetros, el correo dos veces igual, que el comando nombre la
   instalación que ya hay, que el clon no haya instalado otra, que la dirección no sea de otra, Caddy como servicio `caddy`, el
   Caddyfile, que `/run/ferrebress-web` no sea de otro usuario y, la primera vez, que haya lugar) antes de cambiar nada. Si no hay
   Caddy, lo instala después.
3. **Paquetes:** Podman (4.4 o más), `uidmap`, `slirp4netns`, `git`, `openssl`, `curl` y `python3`, si faltan.
   Si instaló Podman, apaga el socket, el servicio y el temporizador de actualización de Podman de root, que no
   se usan (ADR-0045 §1 y §3). Además **cosign** en `/usr/local/lib/ferrebress-deploy/cosign`, propio de esta
   instalación (la de preproducción tiene el suyo): lo baja de las *releases* de
   Sigstore en GitHub, en la versión fijada en `deploy/signature.sh`, y lo instala solo si su SHA-256 es el
   fijado (si no, frena). Con él se comprueba la firma de cada imagen; no usa claves, tokens ni secretos.
4. **Usuario `ferrebress`:** de sistema, sin contraseña, sin SSH ni shell; rangos de ids propios; `linger`; un
   agregado de systemd solo para su usuario para que valgan los topes de CPU y memoria. En su systemd apaga
   `podman.socket` y `podman-auto-update.timer`.
5. **El socket** (ADR-0043 §3): crea el grupo `ferrebress-web`, suma a él el usuario con que corre Caddy (su
   único miembro; no entra al grupo `ferrebress` ni a su carpeta) y escribe `/etc/tmpfiles.d/ferrebress-web.conf`,
   que crea ya y en cada arranque `/run/ferrebress-web/` (de `ferrebress`, grupo `ferrebress-web`, `2710`). Ahí
   el contenedor crea `http.sock` (`660`): lo abren solo `ferrebress` y Caddy.
6. **Archivos**, todos escritos como el usuario `ferrebress`, nunca como root: `data/` y `backups/` 700 con
   archivos 600; `env` 600 con los nombres de `env.example`, sin pisar valores (`BACKUP_APP` y `BACKUP_ENVIRONMENT`
   que una instalación anterior dejó ahí pasan al Quadlet); el tema de ntfy en `ntfy-topic`
   (600), fuera de `env` para que el contenedor no lo reciba: se genera sin mostrarse si no estaba, o se pasa
   ahí desde `env` si una instalación anterior lo dejó en `env`.
7. **Imagen:** la de `:main` (o la de `--commit`; si `:main` todavía no existe, la del último commit de `main`),
   fijada por su digest y **solo si la firmó «Despliegue» en `main`** para ese commit; instala el Quadlet (sin
   puerto, con la carpeta del socket), arranca el servicio y espera la salud por el socket. La base se crea con las
   migraciones al arrancar.
8. **Primer correo autorizado** (`app-setup.sh`): solo si todavía no hay ninguno, con SuperAdministrador y
   Administrador mientras ninguna cuenta activa tenga SuperAdministrador; si ya había cuentas y ese correo no
   está, lo dice (`AVISO: --email no se agregó…`) y no agrega nada. Muestra los autorizados. Va antes del
   despliegue automático, así un aviso pendiente no reinicia el contenedor en medio.
9. **Despliegue automático:** copia `switch.sh`, `signature.sh`, `ntfy-listen.sh`, `app.conf` y
   `app-user.sh` a `/usr/local/lib/ferrebress-deploy/` (de root, solo lectura para el usuario, fuera de su carpeta;
   borra `/home/ferrebress/deploy/`, donde los dejaba una instalación anterior) e instala y activa
   `ferrebress-listen.service` (escucha el aviso con una conexión saliente; no abre ningún puerto),
   y `ferrebress-deploy.service` (corre `switch.sh`; también una vez al arrancar la máquina); apaga y borra las
   unidades `ferrebress-notice.*` si quedaron de antes. Si la máquina lo permite, suma el aislamiento con
   espacios de nombres; si no, lo avisa.
10. **Caddy:** escribe `ferrebress.caddy` (con `reverse_proxy unix//run/ferrebress-web/http.sock`) en la carpeta
   de sitios (o junto al Caddyfile principal más una línea `import` al final), corre `caddy validate` y recién
   entonces `systemctl reload caddy` (los otros sitios no se cortan). **Una sola vez**, si el Caddy que corre
   todavía no tiene el grupo `ferrebress-web` (la primera instalación con socket), hace `systemctl restart caddy`
   en lugar del reload, porque un proceso toma sus grupos al arrancar: **todos los sitios de la máquina se cortan
   unos segundos**, y lo dice («Caddy: reiniciado una sola vez…»). Si Caddy lo rechaza o no vuelve, todo lo que
   tocó vuelve a como estaba (y, si había reiniciado, Caddy arranca de nuevo así). La elección queda en
   `/usr/local/lib/ferrebress-deploy/caddy-site` y la próxima instalación la reusa.
11. **Verifica** HTTPS, la salud y las cabeceras de seguridad a través de Caddy: en las direcciones donde Caddy
    escucha (las de `caddy adapt`, por ejemplo por un `default_bind`), después en `127.0.0.1` y por último por la
    dirección pública. Avisa si los parches automáticos no están como pide ADR-0043 §2 y muestra
    `host.engineOverhead`.

### Cómo termina bien

```
HTTPS, salud y cabeceras de seguridad: bien (<dirección donde escucha Caddy>).
host.engineOverhead = <n> MB (conmon y red de Podman; anotalo, ADR-0045)
Listo: https://<subdominio>
```

- Las líneas que empiezan con `AVISO:` no frenan la instalación, pero cada una dice qué falta; leerlas.
- La primera vez con socket aparece antes `Caddy: reiniciado una sola vez (no recargado) para que tome el grupo
  ferrebress-web; …`: es lo esperado, y no vuelve a pasar.
- **Anotar `host.engineOverhead`** en la tabla de aplicaciones o de puertos de la máquina, junto a Ferrebress.
  Si pasa de 50 MB se revisa ADR-0045.
- Los servicios del usuario (`fb` está en [Operar](#operar)):
  ```sh
  fb systemctl --user status ferrebress ferrebress-listen ferrebress-deploy --no-pager
  ```
  `ferrebress` y `ferrebress-listen` quedan `active (running)`.
  `ferrebress-deploy` queda **`inactive (dead)`, y es lo normal**: es un servicio de una sola vez (`oneshot`) que
  corre solo cuando llega un aviso; su última corrida dice `status=0/SUCCESS`.
- **Probar también las otras aplicaciones** de la máquina (su salud o su página), y desde afuera (otra
  computadora o el celular con datos):
  ```sh
  curl -s https://<subdominio>/api/health      # {"version":"<commit de main>"}
  curl -sI https://<subdominio>/               # strict-transport-security, content-security-policy, …
  ```

### Pasar una instalación con puerto al socket

Una instalación hecha cuando Ferrebress publicaba un puerto en `127.0.0.1` pasa al socket volviendo a correr el
instalador **sin `--port`**, con los demás parámetros iguales, después de que «Despliegue» terminó el merge que
trajo el socket. Hasta entonces la versión nueva sigue escuchando en el puerto viejo (sin `LISTEN_SOCKET`), y el
límite de intentos de ingreso cuenta a todos como una sola dirección: conviene no demorarlo. El instalador:

- reescribe el Quadlet sin `PublishPort` y con la carpeta del socket, y reinicia el contenedor: desde ahí hasta
  que Caddy toma el sitio nuevo (unos segundos), Ferrebress responde 502;
- reescribe `ferrebress.caddy` con `reverse_proxy unix//run/ferrebress-web/http.sock` y reinicia Caddy una sola
  vez (por el grupo nuevo): los otros sitios se cortan unos segundos;
- deja libre el puerto viejo. No toca ninguna tabla de puertos de la máquina: esa fila se cambia a mano.

### Acciones recomendadas (ADR-0043 §1; el instalador no las hace)

```sh
sudo ss -ltnup                                         # qué escucha hacia afuera
sudo systemctl disable --now cups.service cups.socket cups.path cups-browsed.service  # si existe y no se imprime
sudo systemctl disable --now ModemManager.service
sudo iscsiadm -m session; lsblk -o NAME,TRAN           # iSCSI: solo si dice «No active sessions» y ningún disco es iscsi
sudo systemctl disable --now iscsid.service iscsid.socket
cat /etc/apt/apt.conf.d/20auto-upgrades                # los dos valores en "1" (parches de seguridad, ADR-0043 §2)
```

Un servicio que no existe da un aviso y no pasa nada. **Nunca** apagar `iscsid` si hay una sesión iSCSI: el
disco de arranque podría estar conectado así.

## Producción en el servidor de pruebas

Dos instalaciones del todo independientes en la misma máquina (ADR-0032 §12). Producción se llama `ferrebress-produccion`:
donde esta guía dice `ferrebress` en un comando de producción, va ese nombre, y `<clon>` es `<clon de producción>`. Pruebas no cambia
ni se reinstala. En los ejemplos, `fbr` es el prefijo de producción:

```sh
alias fbr='sudo runuser -u ferrebress-produccion -- env -C /home/ferrebress-produccion XDG_RUNTIME_DIR=/run/user/$(id -u ferrebress-produccion)'
```

**Antes:** un subdominio nuevo de DuckDNS con la misma IP, y los proyectos de Google de producción ([A6](#5-ingreso-con-google-a6)), nunca los
de pruebas. El subdominio, sin el nombre de nadie: los términos de DuckDNS piden que no coincida con el de una persona.

**Con el local cerrado:** Caddy se reinicia una vez y las páginas de la máquina se cortan unos segundos.

```sh
# 1. Hay lugar: hacen falta 2 GB de memoria disponible y 15 GB de disco, y que quede libre el 10 %. El instalador lo vuelve a mirar.
free -m; df -h /var/lib
# 2. Antes, aprobar en GitHub la versión que corre en pruebas («Pasar una versión a producción», abajo).
# 3. El clon de producción.
git clone https://github.com/<dueño>/<repositorio>.git <clon de producción>
# 4. Instalar. Se puede repetir igual si se corta.
sudo <clon de producción>/deploy/oracle/install.sh --domain <subdominio de producción> --email <correo> --email-again <correo> \
  --ambiente produccion --caddy-sites-dir <carpeta de sitios>
# 5. El cliente de Google de producción y el correo del dueño: los pide, los prueba y los guarda.
sudo <clon de producción>/deploy/google-keys.sh
# 6. Las dos contestan, cada una en su dirección.
curl -s https://<subdominio>/api/health; echo; curl -s https://<subdominio de producción>/api/health; echo
```

**7. Lo último, sin esto las próximas aprobaciones no llegan:** en GitHub, *Settings* → *Environments* → `produccion` → *Environment
secrets*, los dos de producción: `DEPLOY_URL` (`https://<subdominio de producción>`, sin `/` al final) y `DEPLOY_NTFY_TOPIC`, la línea que
muestra, en [tu terminal](#tu-terminal-por-ssh), `sudo cat /home/ferrebress-produccion/ntfy-topic` (después, `clear`).

Sin carpeta de sitios, sin `--caddy-sites-dir`. **Si GitHub no da máquinas** no hay botón para aprobar: agregar `--commit <commit>`, el de
la última versión con imagen firmada, y después `sudo <clon de producción>/deploy/build-here.sh`.

**Para distinguirlas:** la dirección, y el nombre en cada comando. **Todavía ninguna de las dos muestra una franja:** la única que
existe es la de preproducción.

**Cómo queda:** ni un merge, ni un reinicio de la máquina, ni volver a correr el instalador cambian la versión de producción.

## Pasar una versión a producción

**Una sola vez, en GitHub:** *Settings* → *Environments* → *New environment* → `produccion`:
1. *Required reviewers*: tildar y poner tu cuenta, sola. *Prevent self-review*: sin tildar (si no, no te podés aprobar a vos).
2. *Allow administrators to bypass configured protection rules*: sin tildar. *Save protection rules*.
3. *Deployment branches and tags* → *Selected branches and tags* → `main`.
4. *Environment secrets*, los dos de [A5](#4-conectar-github-con-el-servidor-a5) con los valores de producción: `DEPLOY_URL`
   (`https://<subdominio de producción>`) y `DEPLOY_NTFY_TOPIC` (`sudo cat /home/ferrebress-produccion/ntfy-topic`, en tu terminal). Antes de
   instalar no existen: se cargan al final de la instalación. Hasta entonces, una aprobación termina **en rojo** y dice «Aprobada,
   pero producción NO cambió»: la primera vez es lo esperado, y el instalador toma esa versión.

**Cada vez**, con el local cerrado:
1. *Actions* → «Pasar a producción» → *Run workflow* → *Run workflow*.
2. En un minuto, la página de la corrida dice qué trae, en palabras, y si cambia la base. Es la versión que corre en pruebas.
3. *Review deployments* → tildar *produccion* → *Approve and deploy*. O *Reject*, y no pasa nada.
4. Termina en verde: «Producción ya corre esta versión». En rojo, no arrancó y volvió sola a la de antes, con sus datos. Para
   probar de nuevo, aprobarla otra vez.

Las pantallas abiertas siguen andando; cada una toma la versión nueva al volver a abrirse. Lo vendido en los segundos del corte
queda en la computadora y sale solo, con «Seguir vendiendo sin internet» prendido.
Si GitHub no anda: `build-here.sh` ([abajo](#si-github-no-construye-poner-la-versión-a-mano)).

**Volver a la de antes:**

```sh
sudo <clon de producción>/deploy/switch.sh --instalacion ferrebress-produccion --volver
```

Dice cuál es y de cuándo. Si la versión nueva **no cambió la base**, vuelve con los datos de ahora. Si la **cambió**, frena y avisa: la
anterior no la puede abrir, y solo se vuelve con la copia de ese momento, **perdiendo lo hecho después**. Con eso claro, el mismo
comando con `--con-copia`; la base de ahora queda guardada en `backups/`. Antes, que las
computadoras manden lo vendido sin internet: con la copia, lo que falte mandar puede quedar esperando en ellas.

## Mudar producción a su propio servidor

Con el local cerrado. En el servidor nuevo se llama igual, `ferrebress-produccion`, así que los comandos son los mismos.
Servidor y dirección pueden cambiar el mismo día: el paso 5 es para eso.

**Días antes**, en el servidor nuevo: instalar con `--ambiente produccion`, el `--commit` que corre en el viejo y la dirección **nueva** (la que se
compró; si la dirección no cambia, el certificado recién sale en el paso 4). Cargar en su `env` los mismos valores. En Google,
sumar las direcciones nuevas sin sacar las viejas ([Cambiar la dirección](#cambiar-la-dirección)).

1. **En cada computadora que vende:** con internet, abrir la aplicación y mirar que no diga «ventas guardadas». Si dice, esperar que salgan. «Salir».
2. **En el viejo**, sacar los datos y apagarlo, así nadie carga nada que se pierda:
   ```sh
   sudo <clon de producción>/deploy/data-copy.sh export ~/mudanza.tar.gz
   sudo loginctl disable-linger ferrebress-produccion && sudo systemctl stop user@$(id -u ferrebress-produccion)
   ```
   El segundo apaga todo lo de producción, también quien escucha los avisos de versión, y no lo prende un reinicio de la máquina ni
   una aprobación. No alcanza con parar la aplicación: quedarían dos producciones andando.
3. Pasar el archivo con `scp` y, **en el nuevo**:
   ```sh
   sudo <clon de producción>/deploy/data-copy.sh --instalacion ferrebress-produccion import ~/mudanza.tar.gz
   ```
4. **Dirección:** en DuckDNS, cambiar la IP del nombre de siempre a la del servidor nuevo.
5. **Solo si cambia la dirección**, en el nuevo, que también conteste en la vieja:
   ```sh
   sudo <clon de producción>/deploy/oracle/install.sh --domain <dirección nueva> --domain-viejo <dirección vieja> \
     --email <correo> --email-again <correo> --ambiente produccion
   ```
6. En la aplicación: conectar Google Drive y el Gmail, y cargar las claves. No viajan en ningún archivo.
7. **En GitHub**, ambiente `produccion`: `DEPLOY_NTFY_TOPIC` con el tema del servidor **nuevo** (es otro) y, si cambió la
   dirección, `DEPLOY_URL`. Si no, las aprobaciones le siguen avisando al viejo.
8. Una venta chica, anularla, y «Hacer una copia ahora». Borrar `mudanza.tar.gz` en los dos: tiene datos de clientes.
9. Una semana después, en el viejo: `sudo <clon de producción>/deploy/uninstall.sh --instalacion ferrebress-produccion --borrar-datos`.

**Si algo sale mal antes de vender en el nuevo:** volver la IP en DuckDNS y los secretos de GitHub, y en el viejo
`sudo loginctl enable-linger ferrebress-produccion`, que prende todo otra vez.

| Cómo van los datos | Huellas y sesiones | Fotos de productos | Cuándo |
| --- | --- | --- | --- |
| `data-copy.sh` (arriba) | **Siguen**, si la dirección es la misma | Van | El servidor viejo anda |
| Recuperar una copia de Google Drive | **Se registran de nuevo:** la copia no las lleva, tampoco con la misma dirección | Solo si la copia las incluye | El viejo se perdió |

Recuperar la copia: instalar, entrar, conectar el mismo Google Drive y [restaurarla](#restaurar-una-copia-de-drive) (cuando esté, también
desde la pantalla). Las fotos de documentos no viajan en ninguno de los dos (ADR-0026 §2).

## Cambiar la dirección

A qué está atada, y qué pasa con cada cosa:

| Qué | Al cambiar |
| --- | --- |
| Huellas | Son de la dirección: cada persona registra la suya otra vez, en el celular. En la vieja siguen andando mientras conteste |
| Sesiones | Se entra de nuevo con Google |
| Ventas sin mandar | Están en el navegador, bajo la dirección vieja, y **solo salen desde ahí**. Por eso las dos andan un tiempo |
| Preferencias, catálogo guardado | Vuelven solos del servidor |
| Aplicación instalada | Es la de la dirección vieja: se borra el ícono y se instala la nueva |
| Recibos ya mandados | El enlace lleva a la dirección nueva, pero cada empleado vincula otra vez su celular, en persona (ADR-0063 §7) |
| Google: ingreso, Drive y Gmail | Hay que sumar las direcciones nuevas antes. Lo ya conectado sigue |
| Certificado | Caddy lo pide solo cuando la dirección apunta al servidor |
| Cabeceras de seguridad y control de origen | Nada: salen de la dirección con que se entra |

1. **Antes, en Google**, sin borrar lo viejo (`deploy/google.sh … --domain-viejo <vieja>` lo guía). Google dice que puede tardar de 5
   minutos a unas horas:
   - proyecto del ingreso: *Branding* → *Authorized domains* (sumar) y las dos páginas (cambiar); *Clients* → el cliente → sumar
     `https://<nueva>/api/login/google/callback` y `https://<nueva>/api/backup/drive/callback`;
   - proyecto del Gmail: *Clients* → el cliente → sumar `https://<nueva>/api/mail/callback`.
2. La dirección nueva apunta al servidor (`dig +short <nueva>`).
3. **Las dos andan:** el instalador con `--domain <nueva> --domain-viejo <vieja>`.
4. Avisar. Cada persona abre la vieja una vez con internet, para que salga lo que falte; después entra en la nueva, registra su
   huella y la instala.
5. **Un par de semanas después**, `--viejo redirige`: la vieja deja de abrir la aplicación y dice cuál es la nueva, también a quien la tenía
   instalada. Lo que alguien no haya mandado no se borra: vuelve a salir si se corre con `--viejo sirve`.
6. Cuando ya no haga falta: `--domain-viejo ninguno`, y sacar las direcciones viejas de Google. **No soltar el nombre de DuckDNS
   mientras haya enlaces con él:** otra persona podría tomarlo.

**DuckDNS, lo comprobado** (2 de enero de 2027):
- **Google:** su documentación pide HTTPS y un dominio de la lista pública de sufijos, y no nombra a DuckDNS. `duckdns.org` está en
  esa lista, así que `<nombre>.duckdns.org` cuenta como un dominio propio. El cliente publicado de pruebas ya funciona así.
- **Certificados:** por lo mismo, los topes de Let's Encrypt son de cada nombre y no de todo DuckDNS: 50 certificados por semana, 5
  iguales, y 5 validaciones fallidas por hora. Reinstalar muchas veces el mismo día puede agotar los 5 iguales.
- **DuckDNS** es gratis, vive de donaciones y no promete nada: sus términos dejan suspender la cuenta sin aviso. No
  publica un tope de nombres ni un vencimiento. Alcanza para empezar; no para quedarse.

## 4. Conectar GitHub con el servidor (A5)

Una sola vez, para que cada merge se despliegue solo.

1. **Leer el tema**, en [tu terminal](#tu-terminal-por-ssh). Es el único comando que lo muestra:
   ```sh
   sudo cat /home/ferrebress/ntfy-topic
   ```
   Copiá la línea que aparece (64 letras y números) y después `clear` y `exit`.
2. **Crear el ambiente** en GitHub, en el repositorio: *Settings* → *Environments* (menú izquierdo) → *New
   environment* → nombre `pruebas` → *Configure environment*.
3. En *Deployment branches and tags*, elegir *Selected branches and tags* → *Add deployment branch or tag
   rule* → escribir `main` → *Add rule*. Así los secretos llegan solo a las corridas de `main`. **No tocar**
   *Required reviewers* ni *Wait timer*: con ellos cada despliegue esperaría una aprobación.
4. En *Environment secrets* → *Add environment secret*, dos veces:
   | Name | Value |
   | --- | --- |
   | `DEPLOY_NTFY_TOPIC` | la línea copiada en el paso 1 |
   | `DEPLOY_URL` | `https://<subdominio>`, **sin `/` al final** |
   Van como *secrets*, no como *variables*: así no aparecen en los registros de las corridas, que en un
   repositorio público ve cualquiera.
5. **Probarlo:** *Actions* → «Despliegue» → la última corrida que publicó imagen (su resumen dice «Publicada
   `<commit>`») → *Re-run all jobs*. No vuelve a construir: avisa al servidor y espera. Su trabajo `servidor`
   tiene que decir `ntfy respondió 200.` y `Desplegado <commit>.` Si dice «Sin despliegue en el servidor»,
   falta uno de los dos secretos o tiene otro nombre.

## 5. Ingreso con Google (A6)

La app de Google se **publica** («In production»), sin usuarios de prueba, para que el ambiente de pruebas
funcione igual que producción (ADR-0031 §1). Quién entra lo decide solo la lista de correos autorizados de
Ferrebress (el primero lo cargó el instalador; los demás, desde la aplicación).

### Con el script (recomendado)

Google no deja hacer todo por comando: la pantalla de consentimiento y el cliente web se cargan solo en su consola (la única
interfaz que los creaba, la de IAP, [se apagó el 19 de marzo de 2026](https://docs.cloud.google.com/iap/docs/programmatic-oauth-clients);
`gcloud iam oauth-clients` es [solo para otro tipo de cuentas](https://docs.cloud.google.com/iam/docs/workforce-manage-oauth-app)). El script hace lo que se puede y, para lo demás, da la página
exacta y cada valor listo para copiar. Un MCP de Google Cloud no agrega nada: usa el mismo `gcloud`.

1. Con la cuenta del dueño, abrir [shell.cloud.google.com](https://shell.cloud.google.com) (una terminal en el navegador, sin instalar nada):
   ```sh
   git clone https://github.com/<dueño>/<repositorio>.git && cd <repositorio>
   bash deploy/google.sh --parte ingreso --domain <dirección> --ensayo     # solo muestra lo que haría
   bash deploy/google.sh --parte ingreso --domain <dirección>
   ```
   Google pide *Authorize* la primera vez. Crea el proyecto (pregunta antes; no cuesta ni pide tarjeta), prende Google Drive y va
   página por página. Se puede cortar y repetir: encuentra su proyecto. Para pruebas o preproducción, `--ambiente`.
2. Con el cuadro del secreto todavía abierto, en [tu terminal](#tu-terminal-por-ssh) del servidor:
   ```sh
   sudo <clon>/deploy/google-keys.sh
   ```
   Pide el *Client ID* y el *Client secret* (no se ve al pegarlo), los prueba con Google, los guarda en `env`, reinicia y dice si Google
   tiene las dos direcciones de vuelta. Si `OWNER_EMAIL` está vacío, lo pide dos veces. Enter deja lo que ya estaba.
3. **El correo**, cuando se quiera, igual, entrando a Cloud Shell **con el Gmail del negocio**: `--parte correo`. Sus claves se cargan en la
   aplicación.
4. **Al cambiar la dirección:** `--domain <nueva> --domain-viejo <vieja>`, las dos partes; muestra solo lo que cambia.

El correo de Privacidad (`CONTACT_EMAIL`) se carga en Administración → «Parámetros» → «Datos públicos».

### A mano

En [console.cloud.google.com](https://console.cloud.google.com), con la cuenta de Google del responsable:

1. **Proyecto:** arriba, el selector de proyectos → *New project* → nombre (por ejemplo `Ferrebress`) →
   *Create*, y elegirlo en el selector. Menú ☰ → *Google Auth Platform* (si pide *Get started*, pide los mismos
   datos de los pasos 2 y 3).
2. **Audience:** *User type* → *External*. Saltear *Add users*: no hacen falta usuarios de prueba.
3. **Branding:** *App name* (`Ferrebress`), *User support email* y *Developer contact information* (tu
   correo); *Application home page* `https://<subdominio>` (el ingreso) y *Application privacy policy link*
   `https://<subdominio>/privacidad` (Google no deja publicar sin las dos); *Authorized domains*: solo
   `<subdominio>`. Sin logo: con logo, Google pide verificar la app. Términos de servicio, vacío. *Save*.
4. **Data Access:** nada (los alcances `openid`, `email` y `profile` vienen solos).
5. **Clients** → *Create client* → *Application type*: *Web application* → *Name*: `Ferrebress` →
   *Authorized JavaScript origins*: ninguno → *Authorized redirect URIs* → *Add URI* →
   `https://<subdominio>/api/login/google/callback` → *Add URI* → `https://<subdominio>/api/backup/drive/callback`
   (la vuelta de «Conectar Google Drive» de las copias, ADR-0048 §3) → *Create*. En un cliente que ya existe, sumá
   la segunda en *Clients* → el cliente → *Authorized redirect URIs* → *Add URI* → *Save*. **No cierres el
   cuadro** que muestra el *Client ID* y el *Client secret* hasta cargarlos en el paso 7: Google puede no volver a
   mostrar el secreto. Si se pierde, en ese mismo cliente → *Add secret* y usar el nuevo.
6. **Audience** → *Publish app* → *Confirm*. Queda «In production».
7. **Cargarlos en el servidor** con `sudo <clon>/deploy/google-keys.sh` o, en [tu terminal](#tu-terminal-por-ssh), con el editor que
   no deja copias ([por qué](#tu-terminal-por-ssh)):
   ```sh
   SUDO_EDITOR='vim -i NONE -n' sudoedit -u ferrebress /home/ferrebress/env
   ```
   Con las flechas, ir a la línea `GOOGLE_CLIENT_ID=`, apretar `A` (escribe al final de la línea), pegar el
   *Client ID* y apretar Esc; igual en `GOOGLE_CLIENT_SECRET=` con el *Client secret*; en `CONTACT_EMAIL=`, el
   correo que Privacidad muestra para pedir los datos (puede ser uno del negocio: no da ningún rol; es solo el valor
   inicial: al arrancar se copia a Administración → «Parámetros» → «Datos públicos», y desde ahí se cambia); en
   `OWNER_EMAIL=`, el mismo correo del `--email` (la cuenta del dueño, que nunca se muestra:
   [abajo](#recuperar-el-superadministrador)). Sin espacios ni comillas. Guardar y salir: Esc, `:wq` y Enter
   (recién ahí se guarda en el servidor; para salir sin guardar, Esc, `:q!` y Enter). Reiniciar y cerrar:
   ```sh
   sudo runuser -u ferrebress -- env -C /home/ferrebress XDG_RUNTIME_DIR=/run/user/$(id -u ferrebress) systemctl --user restart ferrebress
   clear
   exit
   ```
8. **Probar:** abrir `https://<subdominio>` → *Entrar con Google* → elegir la cuenta del primer correo: tiene
   que entrar. Con una cuenta que no está en la lista, Ferrebress no la deja entrar.

La pantalla de Google puede mostrar el dominio en lugar del nombre de la app hasta verificar la marca, que es
opcional y gratis.

## 6. Token de GitHub para «Pedir el lector nuevo» (A7)

Ferrebress abre un *issue* en el repositorio cuando se pide un lector de planillas nuevo (RF-LP-02). Necesita dos
cosas, y las dos se cargan desde la aplicación, en «Claves de servicios», nunca por la terminal (ADR-0049 §3 y §4):
el repositorio y un token *fine-grained* que solo pueda hacer eso.

1. En GitHub: tu foto (arriba a la derecha) → *Settings* → *Developer settings* (al final del menú izquierdo) →
   *Personal access tokens* → *Fine-grained tokens* → *Generate new token*.
2. *Token name*: `ferrebress-issues`. *Expiration*: un año (la aplicación avisa antes de que venza).
   *Resource owner*: el dueño del repositorio.
3. *Repository access* → *Only select repositories* → el repositorio.
4. *Permissions* → *Repository permissions* → *Issues*: *Read and write*. Nada más (*Metadata* de lectura se
   agrega solo).
5. *Generate token* y copiarlo (empieza con `github_pat_`; no se vuelve a mostrar). Dejá abierta la página de
   GitHub hasta el paso 7.
6. **El repositorio**, en Ferrebress, con el permiso «Claves de servicios» (permisos.md, `secrets.manage`): «Más» →
   «Administración» → «Claves de servicios» → «Pedidos de lectores» → «Cargar el proyecto» (o «Cambiar», al lado de «Proyecto de
   GitHub»). Pide confirmar que sos vos. Escribir `<dueño>/<repositorio>` → «Probar y guardar». Si ya hay un token,
   el servidor lo prueba ahí antes de guardarlo, y todos los que tienen el permiso ven el aviso del cambio. Si
   `GITHUB_ISSUES_REPO` tiene un valor en `env`, ya está cargado: al arrancar, la aplicación lo copia solo si no tiene
   uno, y desde entonces manda el de «Claves de servicios».
7. **El token**, en Ferrebress, con el permiso «Claves de servicios» (permisos.md, `secrets.manage`): «Más» →
   «Administración» → «Claves de servicios» → «Pedidos de lectores» → «Cargar» (o «Reemplazar»). Pide confirmar que sos vos, con la
   huella del celular (RF-US-29). Pegar el token en «La clave» → «Probar y guardar».
   - Antes de guardarlo, el servidor lo prueba contra GitHub: que lea el repositorio del paso 6, que tenga los
     *issues* activos y que pueda escribirlos (edita una etiqueta del repositorio sin cambiarle
     nada: si GitHub lo deja, puede). El repositorio tiene que tener al menos una etiqueta (*label*); GitHub pone
     varias en cada repositorio nuevo.
   - Si no pasa, no lo guarda y dice por qué: vencido o mal copiado, sin permiso de *issues*, GitHub sin respuesta,
     o falta el repositorio (con «Cargar el proyecto»).
   - Si pasa, lo guarda en `data/secrets/github-issues-token` (600) y el renglón dice «Cargada el `<fecha>`».
     Nunca se vuelve a mostrar, ni entero ni en parte, ni queda guardado en el dispositivo. Todos los que tienen
     el permiso ven arriba de la pantalla el aviso de quién la cargó, reemplazó o borró.
8. **Probar:** en Ferrebress, una planilla que no sabe leer → *Pedir el lector nuevo*: aparece un *issue* nuevo
   en el repositorio. Si el token venció, la aplicación dice que no pudo pedirlo: generar otro (pasos 1 a 5) y
   «Reemplazar» en el paso 7. El de antes sigue andando hasta que el nuevo pasa la prueba.

**Una instalación que tiene el token en `env`** (`GITHUB_ISSUES_TOKEN`) sigue andando con él: el renglón dice «Está
en la configuración del servidor». Cuando están los dos, manda el de `data/secrets/`. Para pasarlo a la pantalla, en
este orden:

1. Generar un token **nuevo** (pasos 1 a 5). El de `env` no se copia: no se abre `env` para buscarlo ni se pega en
   ningún lado.
2. «Cargar» el nuevo en «Claves de servicios» (paso 7). El renglón dice «Cargada el `<fecha>`».
3. En GitHub, revocar el **viejo**: *Fine-grained tokens* → el token anterior (por su nombre y su fecha) →
   *Revoke*. Desde ese momento, el de `env` ya no sirve para nada.
4. Recién entonces, en [tu terminal](#tu-terminal-por-ssh), vaciar la línea:
   `SUDO_EDITOR='vim -i NONE -n' sudoedit -u ferrebress /home/ferrebress/env`, ir a la línea
   `GITHUB_ISSUES_TOKEN=` y borrar lo que sigue al `=` (en vim: con las flechas, el cursor sobre el primer
   carácter después del `=`, y `D`, que borra hasta el final de la línea). Guardar y salir: Esc, `:wq` y Enter.
5. Reiniciar y cerrar:
   ```sh
   sudo runuser -u ferrebress -- env -C /home/ferrebress XDG_RUNTIME_DIR=/run/user/$(id -u ferrebress) systemctl --user restart ferrebress
   clear
   exit
   ```
6. **Probar** como en el paso 8.

«Borrar» borra solo el archivo: el de `env`, si está, sigue andando, porque `env` se cambia solo por la terminal.

**Si aparece un aviso de un cambio que nadie de los que tienen el permiso hizo:** revocar el token en GitHub
(*Fine-grained tokens* → el token → *Revoke*), generar otro y «Reemplazar»; después, revisar en Roles quién tiene
«Claves de servicios».

## Por qué los secretos nunca pasan por un chat ni por un agente

Un secreto que pasa por un chat, por un agente o por un registro queda copiado ahí: en el historial de la
conversación, en las notas del agente, en la salida de comandos guardada. Cada copia es una puerta más que no se
puede cerrar. Por eso los cargás vos: los de `env`, en tu terminal (se borra la pantalla y no se pegan en ningún
otro lado); el token de GitHub, desde «Claves de servicios», que lo manda directo al servidor por HTTPS y no lo
guarda en el dispositivo ni lo vuelve a mostrar; el acceso a Google Drive, desde Administración, donde lo recibe el
servidor directo de Google.

Dónde va cada valor (ADR-0049):

| Qué | Dónde | Cómo se carga |
| --- | --- | --- |
| `OWNER_EMAIL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`: deciden quién entra | `env` | Siempre por tu terminal: si se rompen, nadie entra a arreglarlos, y una sesión robada no los puede cambiar |
| Token de GitHub, claves de IA, acceso a Google Drive | `data/secrets/` (un archivo por secreto, 600) | El token de GitHub, desde «Claves de servicios» ([A7](#6-token-de-github-para-pedir-el-lector-nuevo-a7)): solo de escritura, probado antes de guardar, con confirmación y un aviso a todos los que tienen el permiso. El archivo manda sobre `GITHUB_ISSUES_TOKEN` de `env`, que una instalación vieja puede tener todavía. Las claves de la lectura de fotos (Google, Anthropic), igual, solo desde esa pantalla (ADR-0034 §1); el servidor tiene que poder salir a `generativelanguage.googleapis.com` o `api.anthropic.com` (443). Drive, al conectar Drive en «Copias de seguridad» |
| `CONTACT_EMAIL`, `GITHUB_ISSUES_REPO`: datos públicos | Ajustes de la base | `CONTACT_EMAIL`, desde Administración → «Parámetros» → «Datos públicos», con el permiso «Parámetros». `GITHUB_ISSUES_REPO`, desde «Claves de servicios», junto al token ([A7](#6-token-de-github-para-pedir-el-lector-nuevo-a7)), con el permiso de esa pantalla y probado con el token. El de `env` es solo el valor inicial: al arrancar se copia si la base no lo tiene; después, cambiarlo en `env` no hace nada |
| Tema de ntfy, secretos de GitHub Actions, HTTPS y Caddy | Fuera de la aplicación | Por tu terminal o en GitHub |

| Secreto | Qué puede hacer quien lo tenga | Riesgo |
| --- | --- | --- |
| Tema de ntfy (`ntfy-topic`; en GitHub, `DEPLOY_NTFY_TOPIC`) | Hacer que el servidor vuelva a desplegar la imagen de `main`, como mucho una vez por minuto, nunca elegir otra | Bajo. Si se filtró, [cambiarlo](#cambiar-el-tema) |
| Secreto de Google (`GOOGLE_CLIENT_SECRET`) | Hacerse pasar por Ferrebress ante Google | Alto: en ese cliente → *Add secret*, cargar el nuevo y borrar el viejo |
| Token de GitHub (`data/secrets/github-issues-token`, o `GITHUB_ISSUES_TOKEN` en una instalación vieja) | Leer y escribir *issues* del repositorio | Alto: en GitHub, *Revoke*, generar otro y «Reemplazar» en «Claves de servicios» |
| Claves de la lectura de fotos (`data/secrets/photo-gemini-key`, `photo-claude-key`) | Usar esa IA a cuenta del negocio | Medio (alto con una cuenta paga): en la página de claves del proveedor, borrarla, crear otra y «Reemplazar» en «Claves de servicios» |

## Si la instalación la hace un agente

Un agente (una sesión de IA que administra la máquina) puede instalar o poner al día, pero nunca toca secretos.
Pegarle este pedido, con las marcas reemplazadas:

```text
Instalá (o poné al día) Ferrebress en esta máquina con el instalador de <clon>/deploy/oracle/install.sh.
1. Primero leé <clon>/deploy/oracle/install.sh, firewall.sh, <clon>/deploy/install-common.sh,
   install-caddy.sh, app-user.sh, app-setup.sh y app.conf, y <clon>/deploy/oracle/README.md y
   <clon>/deploy/README.md («Cómo se conecta Caddy con cada aplicación: socket»).
2. Comprobá solo con comandos de lectura las convenciones de la máquina de
   <clon>/deploy/README.md («Antes de instalar: convenciones de la máquina»): Caddyfile principal o carpeta
   de sitios, default_bind, ufw o iptables, archivos marcados «no tocar», tabla de puertos, motor de las
   otras aplicaciones, dónde viven los clones, el usuario con que corre Caddy. No supongas ninguna.
3. Comprobá que la imagen :main existe (README de oracle, «Esperar la imagen»).
4. Si Ferrebress ya está instalada, medí ANTES de instalar, y anotalo:
   - host.engineOverhead: ps -u ferrebress -o rss=,comm= (la suma de conmon, slirp4netns o pasta,
     rootlessport y catatonit, en MB);
   - el tiempo de respuesta de la salud a través de Caddy, 50 veces, la mediana y el más lento:
     for i in $(seq 50); do curl -s -o /dev/null -w '%{time_total}\n' https://<subdominio>/api/health; done | sort -n | awk '{t[NR]=$1} END {print "mediana", t[int(NR/2)+1], "máximo", t[NR]}'
     (si desde la máquina no llega por la IP pública, agregá --resolve <subdominio>:443:<dirección donde
     escucha Caddy>, la de «caddy adapt», y usá la misma forma después).
5. El primer correo va dos veces (--email y --email-again): usá los dos que te escribo, cada uno donde va,
   sin copiar uno en el otro; si no son iguales, decímelo y no corras nada. Nunca toques /home/ferrebress/env:
   OWNER_EMAIL y los demás valores los cargo yo.
6. Contame qué va a cambiar en la máquina y el comando exacto que vas a correr, y FRENÁ: no corras el
   instalador hasta que te diga que sí. Decime si Caddy va a reiniciarse una vez (el Caddy que corre no tiene
   el grupo ferrebress-web: grep Groups /proc/$(systemctl show -p MainPID --value caddy)/status contra
   getent group ferrebress-web) y qué otros sitios sirve, porque se cortan unos segundos.
7. Nunca muestres /home/ferrebress/env, /home/ferrebress/ntfy-topic ni ningún secreto, ni me pidas que te los
   pases. Tampoco corras podman inspect, podman exec … env ni systemctl show-environment (ni con --user),
   ni leas /proc/*/environ: muestran los valores de env. Para ver la imagen del contenedor:
   podman ps --format '{{.Image}}'.
8. Si algo falla, mostrame el error con el comando que lo dio y frená; no improvises un arreglo.
9. Al terminar, informá: los AVISO de app-setup.sh (sin los correos); la línea «Ancla:» de los registros
   (sudo runuser -u ferrebress -- env -C /home/ferrebress XDG_RUNTIME_DIR=/run/user/$(id -u ferrebress)
   podman logs --tail 100 ferrebress | grep Ancla), que nunca trae el correo; que el Caddyfile principal no cambió (o la única línea que cambió), dónde quedó el
   sitio y su línea reverse_proxy, si Caddy se recargó o se reinició, la versión que da
   https://<subdominio>/api/health, que las otras aplicaciones siguen respondiendo, el estado de
   ferrebress-listen y ferrebress-deploy (este último inactive (dead) es normal), los AVISO del instalador,
   que el Quadlet ya no tiene PublishPort y que el puerto viejo ya no escucha (sudo ss -ltn), los permisos de
   /run/ferrebress-web y su socket (sudo ls -la /run/ferrebress-web), que otro usuario no entra
   (sudo -u nobody curl -s --unix-socket /run/ferrebress-web/http.sock http://localhost/; echo $? da 7), y
   las mismas dos mediciones del paso 4 DESPUÉS, al lado de las de antes.
10. Si la máquina tiene una tabla de puertos, decime qué fila cambiar: Ferrebress deja su puerto y pasa a
   «socket /run/ferrebress-web/http.sock». No la edites sin que te diga que sí.
```

## Problemas conocidos

| Qué pasa | Por qué | Qué hacer |
| --- | --- | --- |
| «No pude bajar ghcr.io/…: esperá que termine el workflow «Despliegue»…» | La imagen todavía no está publicada, o el paquete es privado | [Esperar la imagen](#2-esperar-la-imagen) y volver a correr el mismo comando. Ese error llega antes de tocar Caddy |
| «falló solo esta verificación: Caddy no sirve https://…» | La verificación no llegó a Caddy. Caddy puede escuchar en una sola dirección (`default_bind`): el instalador ya la toma de `caddy adapt` y prueba ahí, en `127.0.0.1` y por la IP pública | El contenedor y el sitio quedaron instalados. Probar desde afuera con `curl -sI https://<subdominio>/api/health`; si no responde, ver que el subdominio apunte a la máquina, que 80 y 443 estén abiertos y `sudo journalctl -u caddy -n 50` |
| Hay un `ferrebress.caddy` junto al Caddyfile principal y una línea `import …/ferrebress.caddy` en él, en una máquina con carpeta de sitios | Una instalación anterior corrió sin `--caddy-sites-dir` | Volver a correr con `--caddy-sites-dir <carpeta de sitios>`: escribe el sitio en la carpeta y borra el archivo viejo, la línea `import` y su comentario, todo validado; si Caddy rechaza, todo vuelve a como estaba |
| Se corrió el instalador por error (otros parámetros, o sin la carpeta de sitios) | — | Lo que pudo cambiar: reglas de 80 y 443 (solo si estaban cerradas; copia en `rules.v4.before-ferrebress`), paquetes, el usuario `ferrebress` y sus archivos, el contenedor, las dos unidades y el sitio de Caddy (y, sin carpeta de sitios, una línea `import` al final del Caddyfile). No toca otros usuarios, contenedores ni sitios. Es seguro volver a correrlo con los parámetros correctos: deja todo como corresponde. Si no había que instalar, ver [Sacar Ferrebress](#sacar-ferrebress-de-la-máquina) |
| «--port ya no existe: Caddy llega a la aplicación por su socket…» | El comando es de antes del socket | Correrlo igual, sin `--port`. Si el servidor web no es Caddy, [`--sin-caddy`](../README.md#con-otro-servidor-web) |
| «Ferrebress pide --email <correo del dueño> --email-again <el mismo correo>…» | El comando es de antes de pedir el correo dos veces | Agregar `--email-again <correo>`, escrito a mano |
| «--email y --email-again no son el mismo correo.» o «--email: la aplicación no lo toma como correo…» | Un error al escribirlo | Escribirlo bien las dos veces. No cambió nada |
| «AVISO: --email no se agregó: ya había usuarios autorizados…» | La base ya tiene cuentas: el `--email` solo sirve la primera vez | Nada, si es el mismo dueño de siempre. Otro correo se autoriza desde Administración; el dueño se cambia con [Cambiar el correo del dueño](#cambiar-el-correo-del-dueño) |
| La línea «Ancla: sin OWNER_EMAIL y ninguna cuenta activa tiene SuperAdministrador…» en los registros | Falta `OWNER_EMAIL` en `env` o no es un correo | Cargarlo ([A6, paso 7](#5-ingreso-con-google-a6)) y reiniciar |
| El sitio responde 502 después de instalar | Caddy no llega al socket: el Caddy que corre no tiene el grupo `ferrebress-web`, o el contenedor no arrancó | `sudo ls -la /run/ferrebress-web` (tiene que estar `http.sock`, `srw-rw----`, grupo `ferrebress-web`); `grep Groups /proc/$(systemctl show -p MainPID --value caddy)/status` contra `getent group ferrebress-web`. Si falta el grupo, volver a correr el instalador: reinicia Caddy una vez. Si falta el socket, `fb podman logs --tail 50 ferrebress` |
| «/run/ferrebress-web ya existe y no es de ferrebress» | Otra cosa usa esa carpeta | No instalar: ver de quién es (`ls -ld /run/ferrebress-web`) y consultarlo |
| Un comando con un commit, un tema o un ID falla sin explicar por qué | El identificador se completó o se escribió a mano | Copiarlo de donde sale (GitHub, la salida del comando, la consola de Google) y volver a pegarlo entero |
| «Hubo un despliegue hace menos de un minuto» | `switch.sh` no cambia de versión dos veces en 60 s | Esperar un minuto y repetir |
| «… no tiene la firma de .github/workflows/deploy.yml@refs/heads/main para el commit …» | Esa imagen no la publicó «Despliegue» en `main` (alguien movió `:main` o publicó en GHCR desde otra rama o workflow), o es de antes de que se firmaran las imágenes, o el servidor no llegó a Sigstore | No se desplegó nada: sigue la versión que estaba. Ver en *Actions* que la última corrida de «Despliegue» esté en verde y diga «Publicada y firmada»; si está, volver a correrla. Si `:main` la movió otro workflow, es un incidente: revisar quién empuja a GHCR. Para volver atrás, solo sirven las imágenes publicadas desde que se firman |
| `build-here.sh`: «No hay lugar en el disco para construir» | Hacen falta 4 GB libres | Ver qué ocupa (`df -h`, `sudo du -sh /home/ferrebress/*`) y liberar. No cambió nada |
| `build-here.sh`: «No se pudo construir la imagen…» | Arriba están las últimas líneas de la construcción: casi siempre, no se pudo bajar una dependencia | Correrlo de nuevo; si se repite, pasarle esas líneas al agente. No cambió nada |
| «…tiene nombre local, pero no la construyó deploy/build-here.sh» | La línea `Image=` del Quadlet dice `localhost/…`, sin la nota de root | Nadie debería haberla cambiado: avisar. Para salir, `sudo <clon>/deploy/build-here.sh`, que pone una versión de `main` |

## Operar

Los comandos del usuario `ferrebress` llevan un prefijo; en los ejemplos, `fb`:

```sh
alias fb='sudo runuser -u ferrebress -- env -C /home/ferrebress XDG_RUNTIME_DIR=/run/user/$(id -u ferrebress)'
fb systemctl --user status ferrebress --no-pager   # estado
fb systemctl --user restart ferrebress             # reiniciar (después de cambiar env)
fb podman logs --tail 100 ferrebress               # registros (tope propio de 30 MB, ADR-0045 §2)
fb podman stats --no-stream ferrebress             # CPU y memoria
ps -u ferrebress -o rss=,comm=                     # host.engineOverhead: conmon, slirp4netns o pasta
sudo curl -s --unix-socket /run/ferrebress-web/http.sock http://localhost/api/health   # la salud, sin Caddy
sudo du -sh /home/ferrebress/data /home/ferrebress/.local/share/containers   # storage.used
```

- **Configuración y secretos:** `SUDO_EDITOR='vim -i NONE -n' sudoedit -u ferrebress /home/ferrebress/env` (una
  línea `NOMBRE=valor`, sin comillas; como el usuario `ferrebress`, nunca `sudo vim`, [por qué](#tu-terminal-por-ssh)), desde
  [tu terminal](#tu-terminal-por-ssh), y después reiniciar. Nunca se suben al repositorio ni se pegan en un chat.

### Actualizar la aplicación y actualizar el servidor

- **La aplicación** se actualiza sola: cada merge a `main` que cambia la imagen termina desplegado por
  «Despliegue» (ver abajo). Un merge que no cambia la imagen (documentación, pruebas, herramientas) no construye
  ni despliega: el servidor sigue en su versión.
- **Los scripts, las unidades, `app.conf` y el sitio de Caddy** del servidor son copias que deja el instalador;
  un despliegue no los cambia. Cuando un merge cambia algo de `deploy/` (lo muestra `git -C <clon> pull`), volver
  a correr el instalador con los mismos parámetros, `--ambiente` y `--domain` incluidos ([Instalar](#3-instalar)).

#### Poner al día el sitio de Caddy de una instalación que ya existe

Hace falta cuando un merge cambia `deploy/site.caddy`. La aplicación manda sola sus cabeceras (ADR-0068), pero **el archivo de antes de
enero de 2027 pone las suyas encima**: la de permisos niega el micrófono, y **buscar por voz** (ADR-0066) no muestra el botón hasta
cambiarlo. Lo demás anda igual con el archivo de antes y con el nuevo, en cualquier orden, y ninguna cabecera sale dos veces.

1. Ver qué deja hoy. Si dice `microphone=(self)`, ya está al día y no hay que hacer nada más; si dice `microphone=()`, seguir:
   ```sh
   curl -sI https://<subdominio> | grep -i permissions-policy
   ```
2. Con el local cerrado: traer el archivo nuevo, poner la última versión con `switch.sh` (copia la base antes; si ya corre, no hace nada)
   y correr el instalador **con los mismos parámetros de siempre, sin `--commit`**. El instalador toma la última versión sin copiar la
   base: por eso va después, cuando ya es la que corre. Reinicia la aplicación: corta unos segundos.
   ```sh
   git -C <clon> pull
   sudo <clon>/deploy/switch.sh
   sudo <clon>/deploy/oracle/install.sh --domain <subdominio> --email <correo> --email-again <correo> \
     --ambiente <ambiente> --caddy-sites-dir <carpeta de sitios>
   ```
   Sin carpeta de sitios en la primera instalación, sin `--caddy-sites-dir`. Revisa el sitio antes de ponerlo y recarga Caddy sin cortar
   los otros; si Caddy lo rechaza, todo queda como estaba.
3. Repetir el paso 1: tiene que decir `camera=(self), microphone=(self)`.
4. En cada computadora y celular, cerrar Ferrebress y abrirlo de nuevo. La primera vez que se toca el micrófono, Chrome pregunta si lo deja: «Permitir».

Se puede repetir las veces que haga falta: no toca la base, las fotos ni `env`. Preproducción tiene su propio clon y su propio sitio: los
mismos pasos con los suyos. No editar a mano `ferrebress.caddy`: el instalador lo escribe de nuevo.

### Si GitHub no construye: poner la versión a mano

Cuando «Despliegue» no corre (GitHub no da máquinas, o está caído), un merge a `main` no llega solo al servidor. Se
construye ahí mismo, después de cada merge que se quiera poner, desde [tu terminal](#tu-terminal-por-ssh):

```sh
git -C <clon> pull
sudo <clon>/deploy/build-here.sh
```

No hace falta volver a correr el instalador. Muestra el número de la versión, su commit, su fecha, su título y qué corre
ahora, y pregunta: `s` y Enter para seguir; cualquier otra cosa lo deja como estaba. Tarda unos minutos (baja las
dependencias y compila con poca prioridad, así la aplicación sigue andando) y al final cambia la versión como siempre:
copia la base, corta unos segundos y, si la nueva no responde en dos minutos, vuelve sola a la anterior con su base.
Termina con «Listo: corre la versión número …»; el mismo número se ve en la aplicación. No comprueba que los chequeos
hayan pasado: poné solo lo que ya se revisó.

- **Se cortó** (Ctrl+C, se cayó la conexión): mientras construye no cambió nada; correrlo de nuevo. Cuando dice «Cambio de
  versión» ya no se corta: termina solo. Para saber cómo quedó, correrlo de nuevo: si ya corre, lo dice.
- **Otra versión de `main`:** `sudo <clon>/deploy/build-here.sh --commit <commit>`. Si es más vieja que la que corre, avisa.
- **Cuando GitHub vuelve** no hay que hacer nada: la próxima versión firmada, si es la misma o más nueva, entra sola. Una más
  vieja nunca entra sola, tampoco al reiniciar la máquina.
- **Mientras tanto**, cada script dice «Corre una versión construida en este servidor…, sin firma de GitHub»: es lo
  esperado. El instalador, `backup-restore.sh` y los demás andan igual.
- **En una máquina nueva**, primero [instalar](#3-instalar) (toma la última versión firmada) y después este comando; recién
  entonces [restaurar la copia](#restaurar-una-copia-de-drive), que puede ser de una versión más nueva que la firmada.
- Es lo mismo en pruebas y en producción. Preproducción solo toma versiones firmadas: ahí frena.

### Ver que un merge se desplegó

- En *Actions* → «Despliegue», la corrida del merge en verde; su trabajo `servidor` dice `Desplegado <commit>`.
  Si el merge no cambió la imagen, `servidor` queda salteado y el resumen dice en qué commit sigue el servidor.
  En rojo: ntfy no aceptó el aviso, o la versión nueva no informó su commit y quedaron la versión y la base
  anteriores. GitHub avisa por correo.
- Desde cualquier lado: `curl -s https://<subdominio>/api/health` → `{"version":"<commit>"}`.
- En el servidor:
  ```sh
  sudo journalctl --user-unit ferrebress-deploy -n 30     # qué hizo switch.sh
  sudo journalctl --user-unit ferrebress-listen -n 20     # la conexión con ntfy
  ```

Si ntfy no anda, el servidor no se entera del merge hasta el próximo aviso o el próximo arranque; mientras,
`sudo <clon>/deploy/switch.sh` (sin argumentos: la imagen `:main`) despliega a mano.

### Cambiar el tema

Si se filtró: borrarlo, volver a instalar (genera otro) y repetir los pasos 1 y 4 de
[A5](#4-conectar-github-con-el-servidor-a5) con el valor nuevo:

```sh
sudo rm /home/ferrebress/ntfy-topic
sudo <clon>/deploy/oracle/install.sh --domain <subdominio> --email <correo> --email-again <correo> \
  --ambiente <ambiente> --caddy-sites-dir <carpeta de sitios>
```

### Volver atrás

A la versión de antes del último cambio, sin buscar su commit: `--volver`
([cómo anda](#pasar-una-versión-a-producción)). A otra:

Con el commit completo (40 caracteres, copiado de GitHub) de una versión que pasó por `main` y tiene imagen
([comprobarlo](#2-esperar-la-imagen)):

```sh
sudo <clon>/deploy/switch.sh --instalacion ferrebress <commit>
```

Pide el nombre de la instalación, como toda orden que cambia la base o la versión: con otro, o sin él, frena antes
de tocar nada. Copia la base (si al disco no le queda lugar para el doble de lo que ocupa, no despliega), espera que esa versión informe su commit y, si no, deja la versión y la base que estaban. No corre
si hubo un despliegue hace menos de un minuto. Una versión [construida en el servidor](#si-github-no-construye-poner-la-versión-a-mano)
no tiene imagen en GitHub: para volver a ella, `build-here.sh --commit <commit>`. Es transitorio: el próximo merge que publique imagen, el próximo
arranque de la máquina o un `switch.sh` sin argumentos vuelven a `:main`; para que dure, revertir el cambio en
git. Después de cualquier migración, la versión vieja no arranca con la base actual
(ADR-0041 §4) y vuelve sola la que corría: para eso está `--volver --con-copia`. En producción la versión puesta a mano queda, hasta
que se apruebe otra.

**Con copias incrementales elegidas** (Copias de seguridad), antes de volver a una versión que no las conoce: «Hacer una copia ahora», que es
siempre completa. Esa versión no sabe restaurar las incrementales y su retención puede sacar la completa que necesitan; las completas siguen
sirviendo. Al poner de nuevo una que las conoce, las que quedaron sin su completa van solas a la papelera de Drive.

### Copias de la base

Antes de cada cambio de versión, `switch.sh` deja una copia consistente en
`/home/ferrebress/backups/<fecha UTC>-<commit que estaba>.db` (600; las últimas 5), fuera de `data/`, así el
contenedor no las puede tocar. Nunca salen del servidor y no son respaldos: se pierden con la máquina
(RNF-01). Restaurar una, siempre con `fb` (como el usuario `ferrebress`, nunca como root: así un enlace que haya
dejado el contenedor en `data/` no puede hacer que root copie otro archivo):

```sh
sudo ls /home/ferrebress/backups/                                   # elegir la copia
fb systemctl --user stop ferrebress
fb install -m 600 /home/ferrebress/backups/<copia>.db /home/ferrebress/data/ferrebress.db
fb rm -f /home/ferrebress/data/ferrebress.db-wal /home/ferrebress/data/ferrebress.db-shm
fb systemctl --user start ferrebress
```

Lo escrito después de esa copia se pierde. Si la copia es de antes de una migración, desplegar también la
versión que estaba (el commit del nombre) con `switch.sh --instalacion ferrebress <commit>`. Las copias que una versión anterior dejó en
`/home/ferrebress/data/backups/` siguen ahí hasta que se borran (`fb rm -r /home/ferrebress/data/backups`).

### Base de datos (lo que no tiene pantalla, ADR-0032 §8)

`sql.sh` corre una sentencia dentro del contenedor; los valores van como parámetros (`?`), nunca pegados en la
sentencia. Una sentencia que cambia la base pide el nombre de la instalación (`--instalacion ferrebress`); sin él,
solo corren las que leen:

```sh
sudo <clon>/deploy/sql.sh "select id, email, last_seen_at, removed_at from authorized_user"
# Cerrar las sesiones de un celular perdido (vuelve a entrar con Google y la huella):
sudo <clon>/deploy/sql.sh --instalacion ferrebress "delete from session where device = 'phone' and user_id = (select id from authorized_user where email = ?)" <correo>
# Cerrar todas las sesiones de un usuario:
sudo <clon>/deploy/sql.sh --instalacion ferrebress "delete from session where user_id = (select id from authorized_user where email = ?)" <correo>
# Desactivar un usuario (ADR-0031 §5): no entra más, pierde sus roles (no vuelven si se lo activa otra vez) y lo
# que hizo sigue diciendo quién fue. Lo mismo que «Quitar el acceso» en Administración; mejor desde ahí.
sudo <clon>/deploy/sql.sh --instalacion ferrebress "update authorized_user set removed_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') where email = ?" <correo>
sudo <clon>/deploy/sql.sh --instalacion ferrebress "delete from user_role where user_id = (select id from authorized_user where email = ?)" <correo>
sudo <clon>/deploy/sql.sh --instalacion ferrebress "delete from session where user_id = (select id from authorized_user where email = ?)" <correo>
sudo <clon>/deploy/sql.sh --instalacion ferrebress "delete from passkey where user_id = (select id from authorized_user where email = ?)" <correo>
# Volver a activarlo (entra sin roles; se los da alguien desde Administración):
sudo <clon>/deploy/sql.sh --instalacion ferrebress "update authorized_user set removed_at = null where email = ?" <correo>
```

Cada línea se puede repetir sin problema. La del dueño no se desactiva así: vuelve en el próximo arranque
([Cambiar el correo del dueño](#cambiar-el-correo-del-dueño)).

**Lo que se hace con `sql.sh` no queda en Actividad** (ADR-0050 §6): no lo hizo nadie desde la aplicación. Por eso
es solo para emergencias. Nunca tocar las tablas `audit_*` ni `audit_chain_check`: un cambio ahí lo nota la revisión
del registro y abre «Registro cambiado por fuera de la aplicación».

### Comparar el registro de actividad con una copia

Cuando Anomalías muestra «Registro cambiado por fuera de la aplicación», o para comprobarlo con una copia guardada
fuera (la de `resguardo-produccion/` o la anual), que nadie con acceso al servidor pudo cambiar:

1. Bajar de Drive el `.json` de una copia de antes de la fecha de la anomalía (o la de `resguardo-produccion/`).
2. Leer en él `audit.seq` y `audit.hash`: el final de la cadena del registro cuando se copió.
3. Buscar esa entrada en la base:

   ```sh
   sudo <clon>/deploy/sql.sh "select seq, hash, at from audit_entry where seq = ?" <audit.seq>
   ```

4. Si el `hash` es el mismo, el registro hasta esa entrada es el de la copia. Si es otro, o la entrada no está y
   `select pruned_seq from audit_head` es menor que `audit.seq`, alguien cambió el registro por fuera de la
   aplicación: lo de esa copia es lo que pasó. Guardar la copia y la base actual antes de tocar nada.

### Recuperar el SuperAdministrador

`OWNER_EMAIL` es la cuenta del dueño: en cada arranque (un reinicio, un despliegue, la máquina que arranca) queda
autorizada y con SuperAdministrador (y Administrador si nadie lo tiene), sin quitarle nada a nadie (RF-US-30,
ADR-0047 §9). Ninguna otra cuenta recibe nunca un rol fijo así. Quitarle el rol o la cuenta desde la aplicación
dura hasta el próximo arranque. Desde [tu terminal](#tu-terminal-por-ssh):

- **Cargarlo la primera vez (A10)**, también en un servidor instalado antes de que existiera: el mismo correo del
  `--email` de la instalación, como en [A6, paso 7](#5-ingreso-con-google-a6):
  1. `SUDO_EDITOR='vim -i NONE -n' sudoedit -u ferrebress /home/ferrebress/env`; si no hay una línea `OWNER_EMAIL=`, volver a
     correr antes el instalador con los mismos parámetros, que la agrega vacía.
  2. En la línea `OWNER_EMAIL=`, apretar `A`, escribir el correo (sin espacios ni comillas) y guardar y salir:
     Esc, `:wq` y Enter.
  3. Reiniciar: `fb systemctl --user restart ferrebress` (el prefijo `fb`, en [Operar](#operar)).
  4. `fb podman logs --tail 50 ferrebress | grep Ancla` dice `Ancla: cuenta <número> (ya autorizada, ya entró):
     sin cambios.` Si dice que dio un rol, cada SuperAdministrador lo ve también en un aviso en la aplicación.

- **Si roban otra cuenta con SuperAdministrador:**
  1. Reiniciar: `fb systemctl --user restart ferrebress`.
  2. Entrar a la aplicación con la cuenta del dueño y, en Administración, quitarle los roles y la cuenta a la robada.
- **Si roban la cuenta del dueño:** [Cambiar el correo del dueño](#cambiar-el-correo-del-dueño) por otra cuenta
  de Google tuya. La robada se desactiva en la base antes de reiniciar, así el ladrón no tiene tiempo de sacarle
  el rol a la nueva.
- Ver qué pasó: `fb podman logs --tail 50 ferrebress | grep Ancla` muestra la cuenta por su número (nunca el
  correo), si es nueva y si ya entró alguna vez, y qué rol recibió. Si recibió uno, cada SuperAdministrador lo ve
  también en un aviso en la aplicación. Si `OWNER_EMAIL` está vacío o no es un correo, muestra un error
  (cuando nadie tiene SuperAdministrador) y el servidor arranca igual, sin darle un rol fijo a nadie.
- `clear` y `exit`.

### Cambiar el correo del dueño

Por ejemplo, si roban esa cuenta o se deja de usar. `<correo viejo>` y `<correo nuevo>` son cuentas de Google
personales (nunca un correo compartido). Desde [tu terminal](#tu-terminal-por-ssh):

1. `SUDO_EDITOR='vim -i NONE -n' sudoedit -u ferrebress /home/ferrebress/env`, cambiar el correo de `OWNER_EMAIL=` por
   `<correo nuevo>` (sin espacios ni comillas; en vim, `i` para escribir y Esc al terminar), guardar y salir con
   Esc, `:wq` y Enter. Vale desde el próximo arranque.
2. Desactivar la cuenta vieja en la base, con sus roles, sesiones, huellas y códigos (si no fue robada y se la
   quiere conservar sin roles, solo la segunda línea):
   ```sh
   sudo <clon>/deploy/sql.sh --instalacion ferrebress "update authorized_user set removed_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') where email = ?" <correo viejo>
   sudo <clon>/deploy/sql.sh --instalacion ferrebress "delete from user_role where user_id = (select id from authorized_user where email = ?)" <correo viejo>
   sudo <clon>/deploy/sql.sh --instalacion ferrebress "delete from session where user_id = (select id from authorized_user where email = ?)" <correo viejo>
   sudo <clon>/deploy/sql.sh --instalacion ferrebress "delete from passkey where user_id = (select id from authorized_user where email = ?)" <correo viejo>
   ```
3. Reiniciar: `fb systemctl --user restart ferrebress`. Cada SuperAdministrador ve en la aplicación el aviso de
   que la cuenta del dueño recibió los roles fijos.
4. Entrar con la cuenta nueva **en el celular** con Google y registrar la huella: hace falta para los cambios de
   poder, también desde la compu (RF-US-29). Mirar Administración: que la vieja ya no esté y que nadie más tenga un rol fijo
   que no corresponde. Privacidad no cambia (`CONTACT_EMAIL` es otro ajuste).
5. Desde ahí, en los próximos comandos del instalador, `--email <correo nuevo> --email-again <correo nuevo>`.
6. `clear` y `exit`.

### El tema de ntfy no es para el teléfono

El tema de ntfy lleva solo el aviso de GitHub al servidor para desplegar: no trae nada para leer. Si el teléfono
está suscripto a ese tema en la aplicación ntfy, después de poner al día el servidor
([volver a correr el instalador](#3-instalar)), borrar esa suscripción: en ntfy, mantener apretado el tema →
*Unsubscribe* (o el ícono de la papelera). Así el tema queda solo en el servidor y en GitHub.

### Si se renombra el repositorio

Las imágenes nuevas se publican en `ghcr.io/<dueño>/<nombre nuevo>`, un paquete que nace privado, y `switch.sh`
sigue buscando el nombre viejo (el de la línea `Image=`): deja la versión actual y la espera de «Despliegue»
falla. Los datos, el ambiente `pruebas` y sus secretos no cambian.

1. Renombrar el repositorio en GitHub.
2. Volver a correr «Despliegue» y dejar público el paquete nuevo (Preparar, paso 3).
3. En el servidor:
   ```sh
   git -C <clon> remote set-url origin https://github.com/<dueño>/<nombre nuevo>.git
   git -C <clon> pull
   ```
   y volver a correr el instalador con los mismos parámetros.
4. Si se quiere, borrar el paquete viejo en GitHub. No crear un repositorio nuevo con el nombre viejo: rompe la
   redirección de GitHub del nombre viejo al nuevo.

## Restaurar (ADR-0032 §9, RNF-16)

| Falla | Qué pasa / qué hacer |
| --- | --- |
| Se cae el proceso | systemd lo vuelve a arrancar solo (`Restart=on-failure`) |
| Se reinicia la máquina | El servicio arranca con ella (`linger`) y se pone al día con `:main` |
| Se cuelga la máquina | Reiniciarla desde la consola de Oracle |
| Se pierde la máquina | Crear otra (Ampere A1, Ubuntu 24.04), asignarle la IP reservada, preparar su acceso de administración, instalar el Caddy compartido y las otras aplicaciones como estaban, y seguir esta guía desde [Preparar](#1-preparar-una-sola-vez) con los mismos parámetros. **Las fotos se pierden**; la base se recupera desde Google Drive, siguiendo [Restaurar una copia de Drive](#restaurar-una-copia-de-drive); las fotos, las planillas y las capturas, no (RNF-01) |

### Restaurar una copia de Drive

Por SSH y con esta guía a mano (ADR-0048 §12, RF-CF-14). Con la aplicación andando, lo mismo se hace desde la pantalla, sin SSH: «Recuperar
una copia», en Copias de seguridad ([probarlo en pruebas](#probar-en-pruebas-recuperar-una-copia-desde-la-pantalla)). Hace falta Drive conectado
en Copias de seguridad (en una máquina nueva: instalar con el cliente de Google del **mismo** ambiente, entrar con la
cuenta del responsable y conectar Drive; la aplicación vuelve a ver su carpeta).

1. **Elegir la copia:**
   ```sh
   sudo <clon>/deploy/backup-restore.sh lista
   ```
   Muestra las copias de Ferrebress de este ambiente en Drive, de la más nueva a la más vieja, con su tamaño. Con varios
   Google Drive conectados las junta: cada una sale una vez, y al restaurarla la trae del primero que conteste y la tenga
   sana. Si uno no contesta, lo dice y sigue con los otros. El
   nombre dice la fecha y la hora (UTC) y el tipo: `ferrebress-<ambiente>-2026-12-20T0600Z-diaria.db.gz`.
2. **Restaurarla**, con el nombre de la instalación (el que dice «Instalación:» al empezar, `ferrebress`):
   ```sh
   sudo <clon>/deploy/backup-restore.sh --instalacion ferrebress <copia>
   ```
   Sin `--instalacion`, o con otro nombre, frena sin tocar nada: así una orden copiada para preproducción
   (`ferrebress-preproduccion`) no restaura nunca sobre producción. La aplicación la baja de Drive y la comprueba
   antes de tocar nada: que sea de Ferrebress y de este ambiente (por el nombre y por su `.json`), su suma de control, que esté sana, que tenga las filas que tenía y que se ponga al día con las
   migraciones de la versión instalada. Si algo falla, dice qué y **no cambia nada**. Si pasa: para el servicio,
   deja la base de antes al lado (`/home/ferrebress/data/ferrebress.db.before-<fecha UTC>`, con sus `-wal` y `-shm`
   si los tenía), pone la restaurada, arranca y espera que responda. `data/secrets/` (la conexión con Drive, las
   claves cargadas en Administración) y las fotos no se tocan.
   - Una copia **más vieja** que la aplicación instalada la ponen al día las migraciones.
   - Una copia **más nueva** (con una migración que la aplicación no conoce) se rechaza antes de tocar nada:
     primero desplegar una versión que conozca esa migración y repetir.
   - Si la aplicación no arranca con la copia, el script lo dice y deja la base de antes donde estaba: para volver
     a ella, como en [Copias de la base](#copias-de-la-base), con `ferrebress.db.before-<fecha UTC>` en lugar de la
     copia.
3. **A mano, después:**
   - Revisar en Administración los cambios de roles y permisos que listó la terminal: son de después de la copia y
     quedaron como estaban en ella (el aviso «Se restauró la copia…» dice cuántos son). Las cuentas sacadas después
     de la copia siguen sacadas.
   - Revisar los pedidos de supresión de datos que llegaron después de la fecha de la copia (al correo de
     Privacidad) y volver a borrar desde la aplicación a esas personas. La copia no lleva una lista de supresiones:
     si no se hace, sus datos vuelven a estar en el sistema.
4. Todos vuelven a entrar y vuelven a registrar el celular (las sesiones y las llaves no viajan en la copia). En la
   aplicación, «Copias de seguridad» muestra el aviso «Se restauró la copia…» a quienes tienen ese permiso.
   La restauración no queda en la auditoría: no la hizo nadie desde la aplicación.

**El simulacro**, recomendado cada 6 meses: `sudo <clon>/deploy/backup-restore.sh probar <copia>` hace las mismas
comprobaciones en una carpeta aparte, sin tocar la base en uso, y dice cuánto tardó.

**Una copia bajada a mano** (por ejemplo, de `resguardo-produccion/`): bajar de Drive los **dos** archivos de la copia
(`.db.gz` y `.json`; una `.inc.gz` es incremental y sola no sirve: traerla con `bajar`, que la arma entera), pasarlos al servidor con `scp` a una carpeta tuya (no de `/home/ferrebress`; los archivos
mismos, no enlaces) y:

```sh
sudo <clon>/deploy/backup-restore.sh probar-archivo <carpeta>/<copia>                   # el simulacro, si se quiere
sudo <clon>/deploy/backup-restore.sh --instalacion ferrebress desde-archivo <carpeta>/<copia>
rm <carpeta>/<copia> <carpeta>/<copia sin .db.gz>.json        # tienen datos de clientes
```

Una copia de otra aplicación o de otro ambiente se rechaza por su nombre y por su `.json`, también traída a mano: el
servidor de pruebas no restaura nunca copias de producción; se prueban y se restauran fuera de producción solo en
[preproducción](#traer-una-copia-de-producción).

**Recomendación al responsable** (el sistema solo lo recuerda con un aviso): cada mes, copiar en Drive la copia
mensual a `copias-de-seguridad/ferrebress/resguardo-produccion/` con «Hacer una copia». Esa copia no la puede borrar
la aplicación ni quien le robe el acceso.

### Probar en pruebas: recuperar una copia desde la pantalla

La primera vez, en la instalación de **pruebas** y antes de usarlo en producción: la aplicación se apaga con un error a propósito y es el servicio el que la
vuelve a arrancar (ADR-0048 §20), y eso solo se comprueba en un servidor de verdad. Son unos 10 minutos.

1. **En el servidor**, comprobar que el servicio la vuelve a arrancar (tiene que decir `Restart=on-failure`):
   ```sh
   sudo grep Restart /home/ferrebress/.config/containers/systemd/ferrebress.container
   ```
   Si no lo dice, no seguir: falta correr otra vez el instalador.
2. En la aplicación, con la cuenta del SuperAdministrador: Administración → **Copias de seguridad** → «Hacer una copia ahora». Esperar que diga que salió bien.
3. Cargar algo que se note: un cliente nuevo de nombre inventado y una venta. Dejar la aplicación abierta también en otro dispositivo.
4. En **Recuperar una copia** tocar «Elegir una copia» y «Preparar» en la que se hizo recién. Tiene que decir que se pierden esa venta y ese cliente. Hasta acá no cambió nada.
5. Hacer otra venta en el otro dispositivo. Escribir RECUPERAR, tocar «Recuperar esta copia» y poner la huella: tiene que **frenar** y mostrar las dos ventas.
6. Escribir la palabra y poner la huella otra vez. Los dos dispositivos tienen que decir «Se está recuperando una copia» y, en menos de dos minutos, abrir el ingreso solos.
7. Entrar con Google, registrar la huella y mirar: el cliente y las ventas no están; Copias de seguridad muestra el aviso «Se restauró la copia…» y Google Drive sigue conectado.
8. **Volver atrás:** en «Cómo estaba antes de recuperar», «Volver a esta», con los mismos pasos. El cliente y las ventas tienen que volver, con sus fotos.
9. Al terminar, «Borrar» las bases de antes: el número de lo que ocupan tiene que bajar.

**Si en el paso 6 no vuelve sola en 5 minutos:** mirar `fb systemctl --user status ferrebress --no-pager` y arrancarla con
`fb systemctl --user start ferrebress` (el prefijo `fb`, en [Operar](#operar)). Arranca con la copia o, si no puede, vuelve a la base de antes. No borrar
nada de `/home/ferrebress/data/`: ahí está la base de antes (`ferrebress.db.before-…`). Anotar qué pasó y no usarlo en producción todavía.

### Mudar los datos a otra máquina

Si la máquina vieja todavía anda, `data-copy.sh` lleva la base (copia consistente, sin parar) y los archivos,
**sin las fotos de documentos**, que nunca salen del servidor (ADR-0026 §2), y **sin `data/secrets/`** (la conexión
con Drive, las claves cargadas en Administración), que no viaja en ninguna copia (ADR-0049 §1). El archivo va en una
carpeta tuya, no de `/home/ferrebress`:

```sh
sudo <clon>/deploy/data-copy.sh export ~/ferrebress-datos.tar.gz    # en la vieja
# copiarla a la nueva por SSH (scp), instalar y después:
sudo <clon>/deploy/data-copy.sh --instalacion ferrebress import ~/ferrebress-datos.tar.gz    # en la nueva
rm ~/ferrebress-datos.tar.gz                                        # en las dos: tiene datos de clientes
```

El archivo va en una carpeta que solo vos o root pueden cambiar (tu carpeta personal, no la de otra instalación).
`import` pide el nombre de la instalación y solo toma un archivo de la misma aplicación y del mismo ambiente
(`--ambiente` de las dos máquinas). Para el
servicio, deja los datos que había en `data.before-<fecha>` (no los borra), conserva el `data/secrets/` de la nueva y
arranca. Después, en la nueva, reconectar Drive y volver a cargar las claves en Administración si todavía no estaban.

## Preproducción

Una instalación aparte **en la máquina de producción** para probar una versión con los datos de producción antes de
que llegue a producción (CU-23, ADR-0057). Tiene su propio clon, su usuario `ferrebress-preproduccion`, su
contenedor, su carpeta, su `env`, su socket `/run/ferrebress-preproduccion-web/`, su sitio
`ferrebress-preproduccion.caddy` y su subdominio. No hace copias propias en Drive, no sigue `main` sola (ni tema de
ntfy, ni aviso de despliegue, ni despliegue al arrancar la máquina) y entra solo quien autoriza el responsable, como
en producción. El usuario de preproducción no lee nada de producción ni al revés. Tiene los mismos topes de memoria y
CPU que producción (`APP_MEMORY`, `APP_CPUS` de `deploy/app.conf`), así un error de la versión en prueba solo corta
su contenedor.

Los comandos de su usuario llevan su propio prefijo; en los ejemplos, `fbp`:

```sh
alias fbp='sudo runuser -u ferrebress-preproduccion -- env -C /home/ferrebress-preproduccion XDG_RUNTIME_DIR=/run/user/$(id -u ferrebress-preproduccion)'
```

### Armarla (una sola vez)

1. **Subdominio:** en duckdns.org, crear `<subdominio de preproducción>` con la misma IP pública de la máquina de
   producción. Los puertos 80 y 443 ya están abiertos (los usa el Caddy compartido).
2. **Su propio proyecto de Google Cloud**, solo para el ingreso: los pasos de
   [Ingreso con Google](#5-ingreso-con-google-a6) en un proyecto nuevo (por ejemplo `Ferrebress preproducción`),
   con `https://<subdominio de preproducción>` y `https://<subdominio de preproducción>/privacidad` en *Branding*,
   `<subdominio de preproducción>` como único *Authorized domain* y **una sola** *Authorized redirect URI*:
   `https://<subdominio de preproducción>/api/login/google/callback`. **Sin** «Google Drive API» y sin `drive.file`
   en *Data Access*: así no puede ver ni borrar las copias de producción. Publicado («In production»), como el de
   producción. No es el cliente de producción: no se comparte su secreto.
3. **El segundo clon**, en la carpeta donde viven los clones de la máquina:
   `git clone https://github.com/<dueño>/<repositorio>.git <clon de preproducción>`.
4. **Instalar** desde ese clon, con el commit completo de la versión que se quiere probar (la de producción, la
   primera vez; [comprobar que tiene imagen](#2-esperar-la-imagen)):
   ```sh
   sudo <clon de preproducción>/deploy/oracle/install.sh --domain <subdominio de preproducción> \
     --email <correo> --email-again <correo> --ambiente preproduccion --commit <commit> \
     --caddy-sites-dir <carpeta de sitios>
   ```
   Dice primero `Instalación: ferrebress-preproduccion (preproduccion)`. Deja en el clon el archivo
   `deploy/ambiente` (de root, fuera de git), que dice `preproduccion`: desde ahí, todos los scripts de ese clon
   hablan con la instalación de preproducción y nunca con la de producción. La primera vez sin `--commit` frena
   sin cambiar nada. Desde un clon de preproducción, otro `--ambiente` frena también; el clon de producción no puede
   instalar preproducción (el instalador frena). Si el clon de preproducción pierde su `deploy/ambiente` (se clonó de
   nuevo o se limpió), el instalador frena sin `--ambiente preproduccion`: producción ya está instalada.
   **Fuera del horario del local:** la primera vez, Caddy se reinicia una sola vez (no se recarga) para tomar el grupo
   nuevo del socket, y **todos los sitios de la máquina, producción incluida, se cortan unos segundos**.
5. **Su `env`**, desde [tu terminal](#tu-terminal-por-ssh), como su usuario:
   `SUDO_EDITOR='vim -i NONE -n' sudoedit -u ferrebress-preproduccion /home/ferrebress-preproduccion/env`. Como en
   [A6, paso 7](#5-ingreso-con-google-a6): `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` del cliente del paso 2,
   `OWNER_EMAIL` (el mismo correo del dueño) y `CONTACT_EMAIL`. `BACKUP_APP` (`ferrebress`) y
   `BACKUP_ENVIRONMENT` (`preproduccion`) no están en `env`: los puso el instalador en el Quadlet.
   `GITHUB_ISSUES_TOKEN` queda vacío.
   Reiniciar: `fbp systemctl --user restart ferrebress-preproduccion`; después, `clear` y `exit`.
6. **Probar:** `https://<subdominio de preproducción>` → *Entrar con Google* con la cuenta del dueño.

### Poner una versión

Poné en preproducción solo versiones posteriores a la franja (el merge del PR 313): una anterior no la muestra.

Preproducción solo cambia de versión cuando el responsable lo pide, con el commit completo (40 caracteres,
copiado de GitHub) de una versión que pasó por `main` y tiene imagen ([comprobarlo](#2-esperar-la-imagen)):

```sh
sudo <clon de preproducción>/deploy/switch.sh --instalacion ferrebress-preproduccion <commit>
```

Dice primero `Instalación: ferrebress-preproduccion (preproduccion)`. Solo acepta la imagen que firmó «Despliegue»
en `main` para ese commit; sin commit, frena. Como en producción, copia la base, espera que la versión informe su
commit y, si no, vuelve a la versión y la base que estaban. Al arrancar, la versión corre sus migraciones sobre los
datos que tiene: así se prueba que una migración anda con los datos reales. **Fuera del horario del local:**
restaurar y migrar usan la CPU de la máquina que comparte con producción.

Volver a correr el instalador (después de un `git -C <clon de preproducción> pull` que cambió `deploy/`) va con los
mismos parámetros **sin** `--commit`: deja la versión que corre.

### Traer una copia de producción

La copia la baja la instalación de producción de la misma máquina y la restaura la de preproducción: no pasa por otra
computadora (ADR-0057 §5, RF-CF-24). Preproducción no tiene Drive: en su clon, `lista`, `probar <copia>` y
`<copia>` dicen que se baje la copia en producción. Restaurar usa CPU de la máquina que comparte con producción:
**fuera del horario del local.**

1. **Una carpeta de root** para los dos archivos, fuera de las dos instalaciones (la primera vez), por ejemplo en
   tu carpeta personal: `sudo install -d -m 700 <carpeta>`. `bajar` solo deja la copia en una carpeta que existe, no
   es un enlace, es de root y es 700, y que no está dentro de otra que pueda cambiar alguien más que vos o root.
2. **Bajarla, desde el clon de producción:** elegir la copia con
   `sudo <clon de producción>/deploy/backup-restore.sh lista` y
   ```sh
   sudo <clon de producción>/deploy/backup-restore.sh bajar <copia> <carpeta>
   ```
   Dice primero `Instalación: ferrebress (produccion)`. La aplicación de producción la baja de Drive y comprueba su
   suma de control (contra su `.json` y contra la que guardó al copiarla), y anota en el `.json` a quiénes se sacó y
   qué roles y permisos hay en producción en ese momento; root deja el `.db.gz` y el `.json` en `<carpeta>` (solo
   root los lee) y los borra de la carpeta de producción. Si no coincide, no deja nada. La copia para preproducción
   sale siempre de `bajar`: una traída de Drive a mano, o bajada con una versión anterior de producción, no dice a
   quiénes se sacó, y preproducción no la prueba ni la restaura.
3. **Probarla en preproducción**, si se quiere, sin tocar su base:
   `sudo <clon de preproducción>/deploy/backup-restore.sh probar-archivo <carpeta>/<copia>`.
4. **Restaurarla en preproducción**, con su nombre:
   ```sh
   sudo <clon de preproducción>/deploy/backup-restore.sh --instalacion ferrebress-preproduccion desde-archivo <carpeta>/<copia>
   ```
   Dice primero `Instalación: ferrebress-preproduccion (preproduccion)`. Acepta solo una copia de producción (por el
   nombre y por su `.json`) y la comprueba como en [Restaurar una copia de Drive](#restaurar-una-copia-de-drive); una
   copia más nueva que la versión instalada se rechaza: primero [poner una versión](#poner-una-versión) que la
   conozca. Antes de tocar nada comprueba que, con la copia descomprimida, al disco le quede el espacio libre mínimo
   de las copias (el ajuste de la base, nunca menos que su mínimo de seguridad): si no, no toca nada y dice cuánto
   falta. Preproducción guarda **una sola base de antes**: al restaurar bien, borra las anteriores.
5. **Borrar los dos archivos** (tienen todo adentro, también los sueldos, aunque la base restaurada ya no los tenga). El
   script lo ofrece al terminar; a mano, y para comprobar que la carpeta quedó vacía (no muestra nada):
   `sudo rm <carpeta>/<copia> <carpeta>/<copia sin .db.gz>.json` y `sudo ls -A <carpeta>`. Una orden que se corta
   (Ctrl-C, la conexión SSH que se pierde) borra al terminar lo que dejó a medias, en la carpeta y en `data/`.
6. **A mano, después**, como en producción: revisar en Administración de preproducción los cambios de roles y
   permisos que listó la terminal, y volver a borrar ahí a quienes pidieron la supresión de sus datos después de la
   fecha de la copia. Todos vuelven a entrar.
7. **Mientras dura la prueba:** a quien se saque en producción después de `bajar` también hay que sacarlo en
   preproducción (Administración → «Quitar el acceso»), traer otra copia o vaciar los datos: lo que cambia en
   producción después de `bajar` no llega solo, y hasta entonces esa persona todavía entra a preproducción y ve datos
   reales.

### Durante una prueba

- **Sin claves de afuera:** el token de GitHub, las claves de IA y la conexión con Drive no viajan en una copia y
  preproducción empieza sin ellas. No se cargan, salvo que una prueba en particular las necesite; sin ellas, lo que
  las usa dice que no pudo y todo sigue a mano. Si una prueba las necesitó, se borran al terminar (las borra el
  paso siguiente).
- **Al terminar cada prueba, vaciar los datos:** un dato real no queda en preproducción más de lo necesario. Para
  el servicio, borra todo lo que hay en `data/` (la base, las bases de antes, los archivos y las claves cargadas) y
  las copias de `backups/`, y arranca con una base nueva, vacía, donde solo entra la cuenta del dueño
  (`OWNER_EMAIL`):
  ```sh
  fbp systemctl --user stop ferrebress-preproduccion
  fbp find /home/ferrebress-preproduccion/data /home/ferrebress-preproduccion/backups -mindepth 1 -delete
  fbp systemctl --user start ferrebress-preproduccion
  ```

### Sacarla de la máquina

```sh
sudo <clon de preproducción>/deploy/uninstall.sh --instalacion ferrebress-preproduccion --borrar-datos
sudo rm -r <clon de preproducción>
```

No toca producción ni pruebas. Después, en duckdns.org, borrar `<subdominio de preproducción>`, y en Google Cloud, su proyecto.

## Sacar Ferrebress de la máquina

Borra la base, las fotos y las copias locales de esa instalación; las de Google Drive quedan. Las demás de la máquina siguen igual:

```sh
sudo <clon>/deploy/uninstall.sh --instalacion ferrebress --borrar-datos     # o ferrebress-produccion, desde su clon
```

Las reglas de 80 y 443 quedan: las usa el Caddy compartido.

# Ferrebress en la VPS de Oracle

Preparar, instalar, operar y restaurar Ferrebress en la VPS Ampere A1 con Ubuntu 24.04, compartida con otra
aplicación (ADR-0032, ADR-0043, ADR-0045). Lo común está en [deploy/](../README.md).

Nada de la máquina (IP, dominio, usuarios, otras aplicaciones) se escribe en el repositorio: va en los
parámetros o en el servidor. En los comandos, `<subdominio>`, `<puerto>`, `<correo>` y `<dueño>` se reemplazan.

## Qué hace `install.sh`

Se corre con `sudo` desde un clon del repositorio. Es la instalación **y** la restauración; correrla de nuevo
repara sin perder nada. Solo **agrega**: no toca otros usuarios, contenedores, sitios ni reglas.

1. **Firewall** (`firewall.sh`): abre 80 y 443 si están cerrados, antes del `REJECT` de la imagen de Oracle,
   en vivo y en `/etc/iptables/rules.v4` (guarda una copia `rules.v4.before-ferrebress`). Con `ufw` activo,
   usa `ufw allow`. No borra ni reordena ninguna regla.
2. **Paquetes:** instala Podman (≥ 4.4), `uidmap`, `slirp4netns` y `python3` si faltan. Si los instaló él, apaga el
   socket y el servicio de Podman de root y su temporizador de actualización automática, que Ferrebress no
   usa (ADR-0045 §1 y §3). Nada más del sistema se apaga.
3. **Usuario `ferrebress`:** de sistema, sin contraseña, sin SSH ni shell; rangos de ids propios para Podman
   sin root; `linger` para que su servicio arranque con la máquina; un agregado de systemd **solo para su
   usuario** (`/etc/systemd/system/user@<uid>.service.d/ferrebress.conf`) para que valgan los topes de CPU y
   memoria. En el systemd de ese usuario apaga `podman.socket` y `podman-auto-update.timer`, que el paquete
   de Podman activa para todos los usuarios; no toca los de otros usuarios ni la configuración global.
4. **Archivos:** `data/` 700 con base y archivos 600; `env` 600 completado con los nombres de `env.example`
   sin pisar valores.
5. **Imagen:** la de `:main`, la última publicada por el workflow «Despliegue» (o `--commit <sha>`; si
   `:main` todavía no existe, la del último commit de `main`), fijada por su digest; el Quadlet en
   `~ferrebress/.config/containers/systemd/`; arranca el servicio y espera `/api/health`. La base se crea
   con las migraciones al arrancar.
6. **Despliegue automático** (ADR-0032 §4–5): copia `switch.sh` y `ntfy-listen.sh` a `~ferrebress/deploy/`
   (de root, solo lectura para el usuario), instala y activa `ferrebress-listen.service` (escucha el aviso con
   una conexión saliente; no abre ningún puerto) y `ferrebress-deploy.service` (corre `switch.sh`; también una
   vez al arrancar la máquina). Si la máquina lo permite, suma el aislamiento con espacios de nombres; si no,
   lo avisa. `env` recibe `DEPLOY_NTFY_TOPIC`, generado sin mostrarse, si no lo tenía.
7. **Primer correo autorizado:** solo si todavía no hay ninguno.
8. **Caddy**, de una de dos formas (ver [Dónde va el sitio de Caddy](#dónde-va-el-sitio-de-caddy)): escribe
   `ferrebress.caddy` junto al Caddyfile principal y le **agrega** una línea `import`, o, con
   `--caddy-sites-dir`, lo escribe en la carpeta de sitios que el Caddyfile principal ya importa, sin tocarlo.
   Corre `caddy validate` y recién entonces `systemctl reload caddy` (los otros sitios no se cortan). Si Caddy
   lo rechaza, todo lo que tocó vuelve a como estaba.
9. **Verifica** HTTPS, `/api/health` y las cabeceras de seguridad a través de Caddy: primero en las
   direcciones donde Caddy escucha (las que dice `caddy adapt`, por ejemplo por un `default_bind`), después en
   `127.0.0.1` y por último por la dirección pública. Si falla, avisa que el contenedor y el sitio quedaron
   instalados y que falló solo la verificación. Además avisa si los parches automáticos no están como pide
   ADR-0043 §2 y muestra `host.engineOverhead`.

Con un Caddy anterior a 2.10, un pedido que pasa el tope de tamaño responde 502 en vez de 413 (se corta igual).

Supone el Caddy compartido instalado como servicio de systemd `caddy` (paquete de Ubuntu o de Caddy) con su
Caddyfile en `/etc/caddy/Caddyfile` (otra ruta: `--caddyfile <ruta>`). Si no lo encuentra, se detiene antes
de tocar nada.

### Dónde va el sitio de Caddy

- **Sin parámetro:** `ferrebress.caddy` junto al Caddyfile principal, más una línea
  `import <carpeta del Caddyfile>/ferrebress.caddy` al final del Caddyfile.
- **Con `--caddy-sites-dir <carpeta de sitios>`:** para una máquina cuyo Caddyfile principal no se toca y ya
  importa una carpeta de sitios (por ejemplo con `import <carpeta de sitios>/*`). El sitio va en
  `<carpeta de sitios>/ferrebress.caddy` y el Caddyfile principal queda igual. Después de escribirlo comprueba
  con `caddy adapt` que Caddy vea el dominio; si no, borra el sitio, no cambia nada y avisa que el Caddyfile
  principal tiene que importar esa carpeta.

La elección queda anotada en `/home/ferrebress/deploy/caddy-site`: al volver a instalar sin el parámetro se
sigue usando la misma carpeta. Si una instalación anterior usó la forma sin parámetro, la primera con
`--caddy-sites-dir` borra ese archivo y su línea `import` (y los devuelve si Caddy rechaza la configuración).

## Preparar (una sola vez)

1. **Subdominio** (ADR-0032 §7): en duckdns.org, entrar, crear `<subdominio>` y poner la IP pública
   reservada de la VPS. No hace falta el actualizador de DuckDNS: la IP no cambia.
2. **Red de Oracle:** en la consola, la *security list* (o el NSG) de la VCN de la VPS debe dejar entrar TCP
   80 y 443 desde `0.0.0.0/0`. Si la otra aplicación ya tiene HTTPS, ya están.
3. **Imagen pública en GHCR** (A4): en GitHub, *Packages* → `ferreteria` → *Package settings* → *Change
   visibility* → *Public*. Se comprueba sin sesión:
   `curl -s "https://ghcr.io/token?scope=repository:<dueño>/ferreteria:pull"` devuelve un `token`.
4. **Puerto local libre** para el contenedor (solo escucha en `127.0.0.1`): ver los usados con
   `sudo ss -ltn` y elegir uno que no aparezca, por ejemplo entre 3000 y 3999. Si la máquina tiene una tabla
   de puertos de sus aplicaciones, anotar ahí el elegido.
5. **Convenciones de la máquina.** Antes de instalar se averiguan, sin suponerlas, porque cambian qué
   parámetros se pasan:
   - **Caddy:** si el Caddyfile principal se puede tocar, o si dice que no y cada aplicación va en una carpeta
     de sitios que él importa: en ese caso va `--caddy-sites-dir <carpeta de sitios>`. También en qué
     dirección escucha (`default_bind`): el instalador la toma sola para verificar, pero conviene saberla.
   - **Firewall:** si lo maneja `ufw` (el instalador lo usa si está activo) o `iptables` directo.
   - **Archivos que no se tocan:** los que lo dicen en su encabezado, y cualquier regla escrita en la máquina
     (un `README` en `/etc/caddy` o en la carpeta de sitios, por ejemplo).
   - **Otras aplicaciones:** con qué motor de contenedores corren (Ferrebress usa Podman sin root y convive con
     Docker o con otras aplicaciones en Podman sin tocarlas) y qué usuarios y rangos de `/etc/subuid` usan.
   Si alguna convención no la cubre el instalador, se frena y se resuelve antes de correrlo.

## Instalar (A3)

Por SSH, con el usuario administrador:

```sh
git clone https://github.com/<dueño>/ferreteria.git ~/ferreteria   # la primera vez
git -C ~/ferreteria pull                                           # las siguientes
sudo ~/ferreteria/deploy/oracle/install.sh --domain <subdominio>.duckdns.org --port <puerto> --email <correo>
# si el Caddyfile principal no se toca y ya importa una carpeta de sitios, agregar:
#   --caddy-sites-dir <carpeta de sitios>
```

Termina con `Listo: https://<subdominio>.duckdns.org`. Anotar el `host.engineOverhead` que muestra.
Después de instalar, **probar también la otra aplicación** (ADR-0043 §1). La primera vez, seguir con
[Despliegue automático](#despliegue-automático) (A5).

**Si la instalación la hace un agente** (una sesión de IA que administra la máquina), el pedido le indica:
primero leer `install.sh`, `install-common.sh` e `install-caddy.sh` y comprobar el punto 5 de «Preparar» solo
con comandos de lectura; contar qué va a cambiar y **frenar antes de correr el instalador** hasta tener el
visto bueno; nunca mostrar `/home/ferrebress/env`; y ante un error, mostrarlo con el comando que lo dio en
lugar de improvisar un arreglo. Los secretos (el tema de ntfy, el cliente de Google) se leen y se cargan desde
una terminal propia, nunca a través del agente.

Una instalación anterior se actualiza igual: `git pull` y el mismo comando, con los mismos parámetros. Agrega
lo que falte (por ejemplo, el despliegue automático) sin tocar la base, las fotos ni los valores de `env`.

### Verificar desde afuera

Desde otra computadora o el celular con datos:

```sh
curl -s https://<subdominio>.duckdns.org/api/health
# {"version":"<commit de main>"}
curl -sI https://<subdominio>.duckdns.org/
# strict-transport-security, content-security-policy, x-content-type-options: nosniff,
# referrer-policy: same-origin, permissions-policy: camera=(self), …
```

### Acciones recomendadas (ADR-0043 §1; el script no las hace)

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

## Operar

Los comandos del usuario `ferrebress` llevan este prefijo (en los ejemplos, `fb`):

```sh
alias fb='sudo runuser -u ferrebress -- env -C /home/ferrebress XDG_RUNTIME_DIR=/run/user/$(id -u ferrebress)'
fb systemctl --user status ferrebress          # estado
fb systemctl --user restart ferrebress         # reiniciar
fb podman logs --tail 100 ferrebress           # registros (tope propio de 30 MB, ADR-0045 §2)
fb podman stats --no-stream ferrebress         # CPU y memoria
ps -u ferrebress -o rss=,comm=                 # host.engineOverhead: conmon, slirp4netns, rootlessport
sudo du -sh /home/ferrebress/data /home/ferrebress/.local/share/containers   # storage.used
```

- **Configuración y secretos:** `sudo nano /home/ferrebress/env` (una línea `NOMBRE=valor`, sin comillas) y
  después `fb systemctl --user restart ferrebress`. Nunca se suben al repositorio ni se pegan en un chat.
- **Actualizar la aplicación:** lo hace solo el despliegue automático con cada merge a `main` que cambia la
  imagen. Un merge de solo documentación (o de pruebas o herramientas) no construye ni despliega: el servidor
  sigue en la versión que tenía. Volver a correr `install.sh` también deja la imagen `:main`.
- **Actualizar los scripts del servidor:** `switch.sh` y `ntfy-listen.sh` del servidor son copias en
  `/home/ferrebress/deploy/`, y el despliegue no las cambia. Cuando un merge cambia `deploy/` (por ejemplo,
  `switch.sh`), hay que traerlo y volver a correr la instalación con los mismos parámetros:
  `git -C ~/ferreteria pull` y el comando de [Instalar](#instalar-a3).
- **Volver a una versión:** ver [Volver atrás](#volver-atrás).

### Despliegue automático

Cada merge a `main` que cambia la imagen termina desplegado solo (ADR-0032 §4–5, ADR-0041 §6): el workflow
«Despliegue» publica la imagen, mueve la etiqueta `:main` a ella, manda un aviso vacío al tema secreto de ntfy y
espera que `/api/health` informe el commit nuevo. Un merge que no cambia ningún archivo de la imagen (por
ejemplo, solo documentación) no construye ni avisa: el resumen de la corrida dice «Sin imagen nueva: el servidor
sigue en `<commit>`». El servidor escucha ese tema con una conexión saliente (no abre nada hacia internet), no
lee el contenido del aviso y siempre despliega la imagen `:main`; si ya es la que corre, no hace nada. Antes de
cambiar copia la base; si la versión nueva no informa su commit, vuelve sola a la anterior y a esa copia. Al
arrancar la máquina se pone al día con `:main`.

**Conectar GitHub con el servidor (A5, una sola vez):**

1. Volver a correr la instalación con los mismos parámetros (ver [Instalar](#instalar-a3)): agrega el
   despliegue automático y genera el tema.
2. Leer el tema. Correrlo **vos**, en tu terminal por SSH: no a través de un agente ni de un chat, porque el
   tema quedaría en esa conversación. Es el único comando que lo muestra:
   ```sh
   sudo sed -n 's/^DEPLOY_NTFY_TOPIC=//p' /home/ferrebress/env
   ```
   Copiar la línea que aparece (64 letras y números) y después borrar la pantalla con `clear`.
3. En GitHub, en el repositorio: *Settings* → *Environments* → *New environment* → nombre `pruebas` →
   *Configure environment*. En *Deployment branches and tags* elegir *Selected branches and tags* → *Add
   deployment branch or tag rule* → `main`. Así los secretos solo llegan a corridas de `main`.
4. En ese ambiente, *Environment secrets* → *Add environment secret*, dos veces:
   | Name | Value |
   | --- | --- |
   | `DEPLOY_NTFY_TOPIC` | la línea copiada en el paso 2 |
   | `DEPLOY_URL` | `https://<subdominio>.duckdns.org` (sin `/` al final) |
   Los dos van como *secrets* (no *variables*): así no aparecen en los registros de las corridas, que en un
   repositorio público ve cualquiera.
5. Probarlo sin esperar un merge: *Actions* → «Despliegue» → la última corrida que publicó imagen (su resumen
   dice «Publicada `<commit>`») → *Re-run all jobs*. No vuelve a construir: avisa al servidor y espera.

Mientras falten esos secretos, el workflow publica la imagen y deja el aviso «Sin despliegue en el servidor».

**Ver que un merge se desplegó:**

- En *Actions* → «Despliegue», la corrida del merge en verde; su trabajo `servidor` dice
  `Desplegado <commit>`. Si el merge no cambió la imagen, `servidor` queda salteado y el resumen dice en qué
  commit sigue el servidor. En rojo: ntfy no aceptó el aviso, o la versión nueva no informó su commit y quedaron
  la versión y la base anteriores. GitHub avisa por correo.
- Desde cualquier lado: `curl -s https://<subdominio>.duckdns.org/api/health` → `{"version":"<commit>"}`.
- En el servidor:
  ```sh
  sudo journalctl --user-unit ferrebress-deploy -n 30     # qué hizo switch.sh
  sudo journalctl --user-unit ferrebress-listen -n 20     # la conexión con ntfy
  fb systemctl --user status ferrebress-listen            # escuchando (active)
  ```

**Cambiar el tema** (por ejemplo, si se filtró): borrarlo, volver a instalar y repetir los pasos 2 y 4 de A5:

```sh
sudo sed -i '/^DEPLOY_NTFY_TOPIC=/d' /home/ferrebress/env
sudo ~/ferreteria/deploy/oracle/install.sh --domain <subdominio>.duckdns.org --port <puerto> --email <correo>
```

Quien sepa el tema solo puede volver a desplegar la imagen `:main`, como mucho una vez por minuto. Si ntfy no
anda, el servidor no se entera del merge hasta el próximo aviso o el próximo arranque; mientras, se puede
desplegar a mano con `sudo ~/ferreteria/deploy/switch.sh` (sin argumentos: la imagen `:main`).

**Cuando haya ambiente de producción** (no ahora): proteger `main` en *Settings* → *Branches* (o *Rules*): PR
obligatorio, chequeos obligatorios «Revisión» y «Recorridos completos», sin *force push* y sin borrado.

### Si se renombra el repositorio

- Las imágenes nuevas se publican en `ghcr.io/<dueño>/<nombre-nuevo>`, y ese paquete nace privado.
- `switch.sh` sigue buscando con el nombre viejo (el de la línea `Image=` del servidor): no encuentra la imagen
  nueva y deja la versión actual. La espera de `/api/health` del workflow falla y GitHub avisa por correo.
- Los datos, el ambiente `pruebas` y sus secretos no cambian.

Pasos:

1. Renombrar el repositorio en GitHub.
2. Volver a correr «Despliegue» y dejar público el paquete nuevo (como en A4).
3. En el servidor, y después volver a correr `install.sh` con los mismos parámetros:
   ```sh
   git -C ~/ferreteria remote set-url origin https://github.com/<dueño>/<nombre-nuevo>.git
   git -C ~/ferreteria pull
   ```
4. Si se quiere, borrar el paquete viejo en GitHub.
5. No crear un repositorio nuevo con el nombre viejo: rompe la redirección de GitHub del nombre viejo al nuevo.

### Volver atrás

Por SSH, con el commit completo (40 caracteres) de una versión que pasó por `main` (su imagen está en GHCR):

```sh
sudo ~/ferreteria/deploy/switch.sh <commit>
```

Copia la base, espera que esa versión informe su commit y, si no, deja la versión y la base que estaban. No
corre si hubo un despliegue hace menos de un minuto. Es transitorio: el próximo merge a `main` que publique una
imagen, el próximo arranque de la máquina o un `switch.sh` sin argumentos despliegan la imagen `:main` (un merge
de solo documentación no la cambia); para que dure, revertir el cambio en git. Después de una migración
que borra o cambia columnas, la versión vieja puede no arrancar con la base actual (ADR-0041 §4): en ese caso,
restaurar la copia de antes de esa migración.

### Copias de la base

Antes de cada cambio de versión, `switch.sh` deja una copia consistente en
`/home/ferrebress/data/backups/<fecha UTC>-<commit que estaba>.db` (600; las últimas 5). Nunca salen del
servidor y no son respaldos: se pierden con la máquina (RNF-01). Restaurar una a mano:

```sh
sudo ls /home/ferrebress/data/backups/                             # elegir la copia
fb systemctl --user stop ferrebress
sudo install -m 600 -o ferrebress -g ferrebress /home/ferrebress/data/backups/<copia>.db /home/ferrebress/data/ferrebress.db
sudo rm -f /home/ferrebress/data/ferrebress.db-wal /home/ferrebress/data/ferrebress.db-shm
fb systemctl --user start ferrebress
```

Lo escrito después de esa copia se pierde. Si la copia es de antes de una migración, desplegar también la versión
que estaba (el commit del nombre) con `switch.sh`.

### Base de datos (lo que no tiene pantalla, ADR-0032 §8)

`deploy/sql.sh` corre una sentencia dentro del contenedor; los valores van como parámetros (`?`), nunca
pegados en la sentencia:

```sh
cd ~/ferreteria
sudo deploy/sql.sh "select id, email, last_seen_at, removed_at from authorized_user"
# Cerrar las sesiones de un celular perdido (vuelve a entrar con Google y la huella):
sudo deploy/sql.sh "delete from session where device = 'phone' and user_id = (select id from authorized_user where email = ?)" <correo>
# Cerrar todas las sesiones de un usuario:
sudo deploy/sql.sh "delete from session where user_id = (select id from authorized_user where email = ?)" <correo>
# Desactivar un usuario (ADR-0031 §5): no entra más; lo que hizo sigue diciendo quién fue.
sudo deploy/sql.sh "update authorized_user set removed_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') where email = ?" <correo>
sudo deploy/sql.sh "delete from session where user_id = (select id from authorized_user where email = ?)" <correo>
sudo deploy/sql.sh "delete from passkey where user_id = (select id from authorized_user where email = ?)" <correo>
# Volver a activarlo (por ejemplo, si no queda nadie que pueda entrar):
sudo deploy/sql.sh "update authorized_user set removed_at = null where email = ?" <correo>
```

## Restaurar (ADR-0032 §9, RNF-16)

| Falla | Qué pasa / qué hacer |
| --- | --- |
| Se cae el proceso | systemd lo vuelve a arrancar solo (`Restart=on-failure`) |
| Se reinicia la máquina | El servicio arranca con ella (`linger`) |
| Se cuelga la máquina | Reiniciarla desde la consola de Oracle |
| Se pierde la máquina | Crear otra (Ampere A1, Ubuntu 24.04), asignarle la IP reservada, preparar su acceso de administración, instalar el Caddy compartido y la otra aplicación como estaban, y seguir «Instalar» con los mismos parámetros. **La base y las fotos se pierden** mientras no haya respaldos (RNF-01) |

### Mudar los datos a otra máquina

Si la máquina vieja todavía anda, `deploy/data-copy.sh` lleva la base (copia consistente, sin parar) y los
archivos, **sin las fotos de documentos**, que nunca salen del servidor (ADR-0026 §2):

```sh
sudo ~/ferreteria/deploy/data-copy.sh export ~/ferrebress-datos.tar.gz    # en la vieja
# copiarla a la nueva por SSH (scp), instalar con install.sh y después:
sudo ~/ferreteria/deploy/data-copy.sh import ~/ferrebress-datos.tar.gz    # en la nueva
rm ~/ferrebress-datos.tar.gz                                             # en las dos: tiene datos de clientes
```

`import` para el servicio, deja los datos que había en `data.before-<fecha>` (no los borra) y arranca.

## Sacar Ferrebress de la máquina

```sh
fb systemctl --user disable --now ferrebress-listen ferrebress-deploy
fb systemctl --user stop ferrebress
sudo loginctl disable-linger ferrebress
# Borrar el sitio (el archivo que dice /home/ferrebress/deploy/caddy-site) y, si se instaló sin
# --caddy-sites-dir, su línea «import …/ferrebress.caddy» del Caddyfile principal; después:
sudo systemctl reload caddy
sudo rm -r /etc/systemd/system/user@$(id -u ferrebress).service.d
sudo userdel -r ferrebress        # borra su carpeta: la base y las fotos
```

Las reglas de 80 y 443 quedan: las usa el Caddy compartido.

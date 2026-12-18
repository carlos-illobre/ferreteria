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
   memoria.
4. **Archivos:** `data/` 700 con base y archivos 600; `env` 600 completado con los nombres de `env.example`
   sin pisar valores.
5. **Imagen:** la del último commit de `main` (o `--commit <sha>`), fijada por su digest; el Quadlet en
   `~ferrebress/.config/containers/systemd/`; arranca el servicio y espera `/api/health`. La base se crea
   con las migraciones al arrancar.
6. **Webhook de despliegue** (ADR-0032 §4): copia `verify.py` y `switch.sh` a `~ferrebress/deploy/` (de root,
   solo lectura para el usuario) y activa el socket `ferrebress-webhook.socket` en `127.0.0.1:<puerto del
   webhook>` (por defecto `<puerto>`+1, o el que ya tenía; otro: `--webhook-port <puerto>`). No queda nada
   corriendo: systemd arranca un verificador por pedido. `env` recibe `DEPLOY_WEBHOOK_SECRET`, generado sin
   mostrarse, si no lo tenía.
7. **Primer correo autorizado:** solo si todavía no hay ninguno.
8. **Caddy:** escribe `ferrebress.caddy` junto al Caddyfile principal y le **agrega** una línea `import`;
   corre `caddy validate` y recién entonces `systemctl reload caddy` (los otros sitios no se cortan). Si Caddy
   lo rechaza, los dos archivos vuelven a como estaban.
9. **Verifica** HTTPS, `/api/health`, las cabeceras de seguridad y que `/_deploy` rechace un pedido sin firma; avisa si los parches automáticos no
   están como pide ADR-0043 §2 y muestra `host.engineOverhead`.

Con un Caddy anterior a 2.10, un pedido que pasa el tope de tamaño responde 502 en vez de 413 (se corta igual).

Supone el Caddy compartido instalado como servicio de systemd `caddy` (paquete de Ubuntu o de Caddy) con su
Caddyfile en `/etc/caddy/Caddyfile` (otra ruta: `--caddyfile <ruta>`). Si no lo encuentra, se detiene antes
de tocar nada.

## Preparar (una sola vez)

1. **Subdominio** (ADR-0032 §7): en duckdns.org, entrar, crear `<subdominio>` y poner la IP pública
   reservada de la VPS. No hace falta el actualizador de DuckDNS: la IP no cambia.
2. **Red de Oracle:** en la consola, la *security list* (o el NSG) de la VCN de la VPS debe dejar entrar TCP
   80 y 443 desde `0.0.0.0/0`. Si la otra aplicación ya tiene HTTPS, ya están.
3. **Imagen pública en GHCR** (A4): en GitHub, *Packages* → `ferreteria` → *Package settings* → *Change
   visibility* → *Public*. Se comprueba sin sesión:
   `curl -s "https://ghcr.io/token?scope=repository:<dueño>/ferreteria:pull"` devuelve un `token`.
4. **Dos puertos locales libres** (solo escuchan en `127.0.0.1`): `<puerto>` para el contenedor y el siguiente
   para el webhook. Ver los usados con `sudo ss -ltn` y elegir uno que no aparezca y cuyo siguiente tampoco,
   por ejemplo entre 3000 y 3999.

## Instalar (A3)

Por SSH, con el usuario administrador:

```sh
git clone https://github.com/<dueño>/ferreteria.git ~/ferreteria   # la primera vez
git -C ~/ferreteria pull                                           # las siguientes
sudo ~/ferreteria/deploy/oracle/install.sh --domain <subdominio>.duckdns.org --port <puerto> --email <correo>
```

Termina con `Listo: https://<subdominio>.duckdns.org`. Anotar el `host.engineOverhead` que muestra.
Después de instalar, **probar también la otra aplicación** (ADR-0043 §1). La primera vez, seguir con
[Despliegue automático](#despliegue-automático) (A5).

Una instalación anterior se actualiza igual: `git pull` y el mismo comando, con los mismos parámetros. Agrega
lo que falte (por ejemplo, el webhook) sin tocar la base, las fotos ni los valores de `env`.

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
- **Actualizar:** lo hace solo el despliegue automático con cada merge a `main`. Volver a correr `install.sh`
  también deja el último `main` (y actualiza los scripts del servidor).
- **Volver a una versión:** ver [Volver atrás](#volver-atrás).

### Despliegue automático

Cada merge a `main` termina desplegado solo (ADR-0032 §4–5): el workflow «Despliegue» publica la imagen, manda
un pedido firmado a `https://<subdominio>.duckdns.org/_deploy` y espera que `/api/health` informe el commit
nuevo. El servidor siempre despliega el último commit de `main`, nunca uno que diga el pedido.

**Conectar GitHub con el servidor (A5, una sola vez):**

1. Leer el secreto que generó la instalación. Correrlo **vos**, en tu terminal por SSH: no a través de un
   agente ni de un chat, porque el secreto quedaría en esa conversación. Es el único comando que lo muestra:
   ```sh
   sudo sed -n 's/^DEPLOY_WEBHOOK_SECRET=//p' /home/ferrebress/env
   ```
   Copiar la línea que aparece (64 letras y números) y después borrar la pantalla con `clear`.
2. En GitHub, en el repositorio: *Settings* → *Secrets and variables* → *Actions* → pestaña *Secrets* →
   *New repository secret*, dos veces:
   | Name | Secret |
   | --- | --- |
   | `DEPLOY_WEBHOOK_SECRET` | la línea copiada en el paso 1 |
   | `DEPLOY_URL` | `https://<subdominio>.duckdns.org` (sin `/` al final) |
   Los dos van como *secrets* (no *variables*): así no aparecen en los registros de las corridas, que en un
   repositorio público ve cualquiera.
3. Probarlo sin esperar un merge: *Actions* → «Despliegue» → la última corrida → *Re-run all jobs*.

Mientras falten esos secretos, el workflow publica la imagen y deja el aviso «Sin despliegue en el servidor».

**Ver que un merge se desplegó:**

- En *Actions* → «Despliegue», la corrida del merge en verde; su trabajo `servidor` dice
  `Desplegado <commit>`. En rojo: el servidor no aceptó el pedido (el número que respondió está en el registro)
  o la versión nueva no arrancó y quedó la anterior. GitHub avisa por correo.
- Desde cualquier lado: `curl -s https://<subdominio>.duckdns.org/api/health` → `{"version":"<commit>"}`.
- En el servidor:
  ```sh
  sudo journalctl --user-unit ferrebress-deploy -n 30          # qué hizo switch.sh
  sudo journalctl --user-unit 'ferrebress-webhook@*' -n 20     # cada pedido y su respuesta (202, 401…)
  fb systemctl --user status ferrebress-webhook.socket         # el socket, escuchando
  ```

**Cambiar el secreto** (por ejemplo, si se filtró): borrarlo, volver a instalar y repetir A5:

```sh
sudo sed -i '/^DEPLOY_WEBHOOK_SECRET=/d' /home/ferrebress/env
sudo ~/ferreteria/deploy/oracle/install.sh --domain <subdominio>.duckdns.org --port <puerto> --email <correo>
```

Quien tenga el secreto solo puede volver a desplegar lo que ya está en `main`, como mucho una vez por minuto.

### Volver atrás

Por SSH, con el commit completo (40 caracteres) de una versión que pasó por `main` (su imagen está en GHCR):

```sh
sudo ~/ferreteria/deploy/switch.sh <commit>
```

Espera la salud de esa versión y, si no arranca, deja la que estaba. No corre si hubo un despliegue hace menos
de un minuto. Es transitorio: el próximo merge a `main` despliega `main`; para que dure, revertir el cambio en
git. Después de una migración que borra o cambia columnas, la versión vieja puede no arrancar (ADR-0041 §4).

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
fb systemctl --user disable --now ferrebress-webhook.socket
fb systemctl --user stop ferrebress
sudo loginctl disable-linger ferrebress
# Borrar la línea «import …/ferrebress.caddy» del Caddyfile principal y el archivo, y después:
sudo systemctl reload caddy
sudo rm -r /etc/systemd/system/user@$(id -u ferrebress).service.d
sudo userdel -r ferrebress        # borra su carpeta: la base y las fotos
```

Las reglas de 80 y 443 quedan: las usa el Caddy compartido.

# ADR-0032 — Servidor y despliegue: un usuario propio con contenedor sin root en la VPS compartida

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-01, RNF-16, RNF-17, RNF-18, RNF-24, RNF-28; ADR-0021, ADR-0031,
  ADR-0041, ADR-0043, ADR-0045

## Contexto
La VPS **ya existe** (RNF-24): Oracle Ampere A1 (ARM64), 2 OCPU, 12 GB de memoria sin swap, unos 190 GB
de disco, Ubuntu 24.04 LTS, capa gratuita, IP pública reservada. Es **compartida** con otra aplicación y
tiene su convención: cada aplicación corre con **su propio usuario de Linux y su propio motor de
contenedores sin root**, detrás de un **Caddy compartido** que da HTTPS a todas. El
acceso de administración es privado; SSH, con **un solo usuario** administrador, clave y segundo factor.
Restauración a mano con el script de instalación, sin vigías (RNF-16); temporizadores solo como último
recurso (RNF-28). Ambiente de pruebas (RNF-18): un despliegue puede cortar unos segundos. Supuestos
(RNF-20): `uptime.window`, `downtime.restore` (referencia 2 h), `activity.byHour`, `storage.used`.

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Cómo corre | **Contenedor sin root con usuario propio** (motor: ADR-0045) | El patrón de la máquina: quien la opera (persona o agente) ya lo conoce; Node y sus librerías no tocan el sistema ni a la otra aplicación; la misma imagen en cada despliegue y al restaurar | Una capa más (imagen y motor) |
| | Unidades de systemd con Node instalado para el usuario | Una capa menos | Dos formas de operar la máquina; la versión de Node queda en la máquina |
| Imagen | **Se construye en GitHub (ARM64) y se publica en GHCR** | La VPS no compila (no le quita CPU a la otra aplicación); volver atrás es usar otra imagen | La imagen es pública, como el repositorio (no lleva secretos) |
| | Se construye en la VPS | Sin registro | Compila en la máquina compartida en horario de uso |
| Archivos del frontend | **Los sirve la propia instancia** (dentro de la imagen, ya comprimidos) | Caddy solo hace de proxy; cada versión trae sus archivos | Node sirve archivos estáticos (pocos y cacheados por el *service worker*) |
| | Caddy desde una carpeta del usuario | Algo más eficiente | Caddy lee archivos de otro usuario; archivos e instancia se pueden desfasar |
| Instancias | **Una, mientras sea ambiente de pruebas** | Un contenedor, un socket, un `upstream`; la mitad de memoria | Cada despliegue corta unos segundos |
| | Dos alternadas | Sin corte | Hace falta recién en producción (ADR-0021) |
| Disparo | **Aviso por un tema secreto de ntfy**: el servidor mantiene una conexión saliente y despliega cuando llega un mensaje | Ninguna entrada nueva al servidor (nada que atacar desde internet); llega enseguida; los avisos perdidos se recuperan al reconectar; quien sepa el tema solo puede volver a desplegar lo que ya está en `main` | Depende de ntfy.sh para enterarse; un proceso chico residente (la conexión) |
| | Webhook firmado (HMAC) a un verificador detrás de Caddy | Nada residente; sin terceros | Una puerta abierta a internet que hay que blindar (firma, repetición, tamaño, inundación) |
| | Preguntar a GitHub cada tanto (sondeo) | Sin terceros ni entradas | Es un temporizador: descartado por el responsable (RNF-28) |
| | Usuario SSH de GitHub con comando forzado | Conocido | Excepción a «un solo usuario por SSH» |
| | El responsable despliega a mano | Sin piezas | Descartado por el responsable |
| | Runner propio de GitHub en la VPS | Sin SSH | En un repositorio público, código de PRs ajenos podría correr en la máquina; proceso residente |

## Decisión
1. **Carpeta `deploy/`:** todo lo del despliegue vive en `deploy/`; lo propio de un proveedor, en
   `deploy/<proveedor>/` con su `README.md`. Cambiar de proveedor es **agregar** una carpeta. Ningún
   secreto ni dato que identifique la máquina (IP, nombres de host, dominio, usuarios de administración,
   otras aplicaciones): se pasan al instalar. **Lo genérico se separa de lo propio de la
   aplicación** (Constitución 12.8): los scripts, las plantillas del contenedor y de las unidades y los
   workflows toman de `deploy/app.conf` el nombre, el usuario de la imagen, la salud, la carpeta de datos, la base,
   los topes y las cabeceras, así otra aplicación de la misma máquina copia la carpeta y edita solo lo suyo.
   Qué archivo es cada cosa y la tabla de genérico y propio: `deploy/README.md`.
2. **Usuario `ferrebress`** sin contraseña ni SSH, con el motor sin root (ADR-0045) y `linger` activado
   para que su servicio y su socket arranquen con la máquina. Todo lo suyo vive en su carpeta: `data/`
   (base, fotos y planillas; carpeta 700, base 600) y `env` (secretos, 600).
3. **Un contenedor** `ferrebress`, servicio de systemd del usuario, con topes para no molestar a la otra
   aplicación:
   - **ningún puerto publicado:** escucha en un socket Unix, `/run/ferrebress-web/http.sock`, que solo abren su
     usuario y Caddy (ADR-0043 §3; la estrategia de todas las aplicaciones de la máquina, en `deploy/README.md`,
     «Cómo se conecta Caddy con cada aplicación: socket»); `data/` montada; `EnvironmentFile` con `env`;
   - `Restart=on-failure`: actúa solo cuando el proceso termina con error (no es un temporizador) y evita
     que una excepción no prevista deje el local sin sistema hasta que el responsable se entere;
   - 1 CPU y 768 MB de memoria (la base y Node usan unos 150 MB; la máquina no tiene swap);
   - `NoNewPrivileges`, `DropCapability=ALL`; dentro de la imagen, usuario sin privilegios (`USER node`,
     ADR-0041);
   - registros con tope propio de unos 30 MB (ADR-0045);
   - sin actualización automática del motor (sería un temporizador).
   Dos instancias alternadas: desde producción (ADR-0021).
4. **Disparo: aviso por un tema secreto de ntfy**, sin ninguna entrada al servidor.
   - Cuando la revisión de `main` termina bien y el workflow de despliegue publicó una imagen nueva y movió
     `:main` a ella (ADR-0041 §6), publica un mensaje **vacío** en `https://ntfy.sh/<tema>`. Un merge que no
     cambia ningún archivo de la imagen (por ejemplo, solo documentación) no avisa: el servidor sigue igual. El tema es un secreto
     (`DEPLOY_NTFY_TOPIC`, 64 caracteres hexadecimales de `openssl rand`), que vive solo en su propio archivo
     del usuario, `ntfy-topic` (600; no en `env`, así el contenedor no lo recibe), y en los secretos del
     ambiente `pruebas` de GitHub, entregados solo a `main`.
   - En el servidor, `ferrebress-listen.service` (systemd del usuario `ferrebress`, `Restart=always`)
     corre `deploy/ntfy-listen.sh`: **una conexión saliente** a `https://ntfy.sh/<tema>/json`, con la
     dirección pasada a `curl` por su entrada, nunca en la línea de comandos (que cualquier usuario de la
     máquina lee). El servidor no abre ningún puerto ni ruta.
   - **No lee el contenido**: de cada línea toma solo `id`, `event` y si tiene `title`, con patrones estrictos,
     y descarta las de más de 4 KiB. Por cada `event` `message` sin título arranca `ferrebress-deploy.service`
     (`switch.sh` **sin argumentos**); varios avisos juntos arrancan uno solo.
   - **Avisos al teléfono del dueño**, por el mismo tema (sin secreto nuevo; el contenedor sigue sin conocerlo):
     la aplicación deja un texto corto en `data/notices/` (`OWNER_NOTICES`); `ferrebress-notice.path` lo ve
     (inotify, sin reloj) y `deploy/notice.sh` lo manda a `https://ntfy.sh/<tema>` con título y lo borra. El
     teléfono suscripto al tema lo muestra; el mensaje con título no despliega. Un enlace, algo que no es un
     archivo o un texto de más de 500 bytes se descarta sin leerlo
     ([deploy/README.md](../../deploy/README.md#avisos-al-teléfono-del-dueño)).
   - Guarda el último `id`: al reconectar pide `since=<id>` (la primera vez, `since=12h`), así llegan los
     avisos enviados mientras estaba desconectado (ntfy los guarda 12 h). Si no llegan datos en 2 minutos
     (ntfy manda una señal cada 45 s) corta y systemd lo vuelve a conectar: espera avisos, no pregunta por
     reloj.
   - Aislado con lo que permite una unidad de usuario sin espacios de nombres (`NoNewPrivileges`, filtro de
     llamadas al sistema, familias de direcciones, `MemoryMax`…); `ProtectSystem`, `ProtectHome` y
     `PrivateTmp` se agregan solo si la instalación comprueba que la máquina los permite.
   - **Al arrancar la máquina** `ferrebress-deploy.service` corre una vez, después del contenedor, para
     ponerse al día con un merge que no vio. Es un evento, no un temporizador.
   - El workflow espera hasta 10 minutos que `/api/health` informe el commit; si no, queda en rojo y GitHub
     avisa por correo.
   - Los scripts del servidor (`switch.sh`, `signature.sh`, `ntfy-listen.sh`, `notice.sh`) son copias que deja la
     instalación: un cambio en ellos llega al servidor recién al volver a correr la instalación (punto 6), no
     con el despliegue.
5. **`deploy/switch.sh`** nunca toma el destino del aviso:
   - toma un candado (`flock`);
   - baja la imagen **`ghcr.io/<repositorio>:main`** (sin sesión, el paquete es público) y toma su **digest**
     y su commit (la etiqueta `org.opencontainers.image.revision`); si ese digest es el que corre, no hace
     nada (ni copia ni reinicio). Si `:main` todavía no existe, usa la imagen del último commit de `main`
     (`git ls-remote`); si no llega a GHCR, deja la versión actual y termina sin error;
   - no cambia de versión si lo hizo hace menos de 60 s;
   - **despliega solo una imagen firmada** (ADR-0041 §6): `deploy/signature.sh` comprueba con `cosign verify`
     que la firmó `.github/workflows/deploy.yml` en `refs/heads/main` de su repositorio (emisor de GitHub
     Actions) con la anotación `commit=<el commit>`; si no, termina con error sin tocar nada. El permiso de
     escribir en GHCR es de todo el repositorio, no de `main`: cualquier workflow de cualquier rama puede
     publicar una imagen, ponerle cualquier etiqueta y mover `:main`, pero no firmar como `deploy.yml` en `main`.
     Vale también para `switch.sh <commit>` y para la instalación;
   - copia la base con `VACUUM INTO` (copia consistente sin parar) en `~/backups/<fecha>-<commit
     anterior>.db` (600, las últimas 5; nunca salen de la máquina y no son los respaldos de RNF-01). La carpeta
     está fuera de `data/`, la única que el contenedor puede escribir, así una intrusión en la aplicación no
     puede borrarlas ni cambiarlas por enlaces; el commit del nombre sale de `/api/health` y se usa solo si tiene
     forma de commit (si no, `unknown`);
   - baja la imagen, escribe el digest nuevo en el archivo Quadlet, reinicia el servicio
     (`systemctl --user`) y espera que `/api/health` informe **exactamente** el commit de la imagen; si no, vuelve al
     **digest anterior** y a la **copia de la base** (una migración pudo cambiarla) y termina con error; al
     final borra las imágenes viejas (deja la actual y la anterior);
   - **volver atrás a mano:** `switch.sh <commit>`, solo el administrador por SSH (si `/api/health` ya
     informa ese commit, no hace nada).
   Así, aunque alguien sepa el tema, solo puede volver a desplegar la imagen `:main`, como mucho una vez por
   minuto, y el servidor solo la acepta si la firmó el workflow de `main`.
6. **Instalación y restauración:** `deploy/oracle/install.sh` llama a `deploy/install-common.sh`; los
   corre el administrador con `sudo` y son idempotentes:
   - instalan el motor si falta y cosign (la versión fijada en `deploy/signature.sh`, comprobada por su
     SHA-256), crean el usuario y `linger`; instalan el archivo Quadlet, el aviso de despliegue y el servicio de
     despliegue;
   - **root nunca escribe, cambia ni borra nada dentro de la carpeta del usuario**: lo hace como ese usuario
     (`as_app`). La carpeta es del usuario, que podría cambiar cualquier ruta por un enlace a un archivo del
     sistema y esperar a que root la siga. Lo de root (las copias de `switch.sh`, `signature.sh`,
     `ntfy-listen.sh` y `app.conf`, y dónde quedó el sitio de Caddy) vive afuera, en
     `/usr/local/lib/<nombre>-deploy/` (755). Lo mismo `deploy/data-copy.sh` y los comandos de la guía de
     operación que tocan `data/`;
   - completan **solo los valores vacíos** de `env` y nunca pisan los que existen; los secretos nuevos
     salen de `openssl rand` sin mostrarse; los archivos se escriben con `install -m 600`;
   - el dominio y el primer correo autorizado se pasan como parámetros; no hay puerto que elegir;
   - crean el grupo `ferrebress-web`, suman a él el usuario de Caddy y la carpeta del socket en `/run`
     (`systemd-tmpfiles`, también en cada arranque);
   - escriben el bloque de Caddy, corren `caddy validate` y recién entonces `caddy reload` (sin corte para
     la otra aplicación). Solo la primera vez, si el Caddy que corre no tiene todavía el grupo del socket, lo
     reinician en lugar de recargarlo (un proceso toma sus grupos al arrancar): un corte de segundos para todos
     los sitios, aceptado por el responsable;
   - bajan la imagen `:main` (o la de `--commit`), firmada como en el punto 5, crean la base vacía con las
     migraciones si no existe y arrancan;
   - terminan verificando `/api/health` y las cabeceras de seguridad (ADR-0043) desde afuera, y anotan la
     memoria que agrega el motor (`host.engineOverhead`).
7. **DuckDNS:** un subdominio propio de Ferrebress, apuntado una vez a la IP reservada; como la IP no
   cambia, no se actualiza (ningún temporizador).
8. **Operación** en `deploy/oracle/README.md`: los comandos exactos, en términos de SQLite, para lo que
   la aplicación no tiene pantalla (por ejemplo, cerrar las sesiones de un celular perdido o desactivar un
   usuario), además de instalar, restaurar, volver atrás, ver los registros (`podman logs ferrebress`) y
   medir `host.engineOverhead`.
9. **Restauración** (RNF-16):
   | Falla | Quién la resuelve |
   |---|---|
   | Se cae el proceso | systemd lo vuelve a arrancar (`Restart=on-failure`) |
   | Se reinicia la máquina | El servicio arranca con ella (`linger`) y se pone al día con la imagen `:main` |
   | Se cuelga la máquina | El responsable la reinicia desde la consola de Oracle |
   | Se pierde la máquina | El responsable crea otra, le asigna la IP reservada y sigue `deploy/oracle/README.md`; **la base y las fotos se pierden** mientras no estén las copias de la base (ADR-0048, propuesto); con ellas, solo las fotos (RNF-01) |
   El responsable se entera porque los dispositivos muestran «sin conexión» (ADR-0028).
10. **Capa gratuita:** la mantiene el responsable. Riesgo aceptado: Oracle puede reclamar una máquina
    gratuita que considere ociosa; no se genera carga artificial (sería un temporizador).

## Justificación
- **Seguridad:** un solo usuario por SSH (preferencia OK del responsable, no regla fija); el servidor no
  recibe nada desde internet para desplegar y el aviso no elige qué se despliega; una versión que no arranca
  vuelve sola a la anterior con su base; el contenedor no tiene privilegios ni capacidades.
- **Disponibilidad:** el proceso se reinicia solo; la instalación y la restauración son el mismo script.
- **Agentes y KISS:** un solo patrón en la máquina; nada corre por reloj; lo único residente propio es la
  conexión del aviso (un `curl` y un `bash`); lo del proveedor está separado y a la vista.
- **Convivencia (RNF-27):** usuario, motor, socket, archivos y bloque de Caddy propios, sin puertos que choquen; topes de CPU,
  memoria y registros.
- **Costo:** cero; la máquina ya existe.

## Lo que se pierde
- El contenedor suma una capa frente a correr Node directo.
- Mientras sea ambiente de pruebas, cada despliegue corta unos segundos.
- La primera instalación de cada aplicación reinicia Caddy una vez: todos los sitios de la máquina se cortan
  unos segundos.
- Un script propio de escucha (unas decenas de líneas) y una conexión siempre abierta.
- **Dependencia de ntfy.sh, solo para la disponibilidad del despliegue, nunca para su integridad:** si ntfy
  se cae o pierde un aviso, el servidor no se entera hasta el próximo merge o el próximo arranque (o un
  `switch.sh` a mano); quien controle ntfy o sepa el tema solo puede hacer que se despliegue de nuevo la
  imagen `:main`, porque `switch.sh` no lee el aviso.
- Las copias de la base de cada despliegue ocupan disco (las últimas 5), y lo escrito entre la copia y una
  vuelta atrás automática se pierde (son segundos; ambiente de pruebas).
- Una caída de la máquina dura hasta que el responsable se entera y actúa.
- **La firma depende de Sigstore** (sus certificados y su registro público, y su raíz de confianza, que cosign
  guarda en `~/.sigstore`): si no se llega, no se despliega hasta que vuelva (la versión que corre sigue). Las
  imágenes publicadas antes de firmarlas no se pueden volver a desplegar.
- Quien pueda mover `:main` puede volver a poner una imagen **vieja** que `deploy.yml` firmó en su momento: la
  firma prueba el origen, no que sea la última. El servidor la despliega como si fuera `:main`; se corrige con el
  próximo merge que publique imagen o con `switch.sh <commit>`.
- Hasta que haya respaldos, perder la máquina es perder los datos (RNF-01).

## Se revisa si
`downtime.restore` supera la referencia de 2 h, `uptime.window` cae por fallas de la máquina, la memoria
de la máquina pasa el 70 % o `storage.used` pasa el 70 %.

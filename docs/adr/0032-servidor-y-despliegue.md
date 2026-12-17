# ADR-0032 — Servidor y despliegue: un usuario propio con contenedor sin root en la VPS compartida

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-01, RNF-16, RNF-17, RNF-18, RNF-24, RNF-28; ADR-0021, ADR-0031,
  ADR-0041, ADR-0043, ADR-0045

## Contexto
La VPS **ya existe** (RNF-24): Oracle Ampere A1 (ARM64), 2 OCPU, 12 GB de memoria sin swap, unos 190 GB
de disco, Ubuntu 24.04 LTS, capa gratuita, IP pública reservada. Es **compartida** con otra aplicación y
tiene su convención: cada aplicación corre con **su propio usuario de Linux y su propio motor de
contenedores sin root**, en un puerto local, detrás de un **Caddy compartido** que da HTTPS a todas. El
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
| Instancias | **Una, mientras sea ambiente de pruebas** | Un contenedor, un puerto, un `upstream`; la mitad de memoria | Cada despliegue corta unos segundos |
| | Dos alternadas | Sin corte | Hace falta recién en producción (ADR-0021) |
| Disparo | **Webhook firmado** (HMAC) a un verificador que arranca solo cuando llega un pedido | Respeta «un solo usuario por SSH»; nada residente; quien robe el secreto solo puede volver a desplegar lo que ya está en `main` | Un secreto más; un script chico propio |
| | Usuario SSH de GitHub con comando forzado | Conocido | Excepción a «un solo usuario por SSH» |
| | El responsable despliega a mano | Sin piezas | Descartado por el responsable |
| | Runner propio de GitHub en la VPS | Sin SSH | En un repositorio público, código de PRs ajenos podría correr en la máquina; proceso residente |

## Decisión
1. **Carpeta `deploy/`:** todo lo del despliegue vive en `deploy/`; lo propio de un proveedor, en
   `deploy/<proveedor>/` con su `README.md`. Cambiar de proveedor es **agregar** una carpeta. Ningún
   secreto ni dato que identifique la máquina (IP, nombres de host, dominio, usuarios de administración,
   puertos de otras aplicaciones): se pasan al instalar.
   ```
   deploy/
     README.md            qué es común, cómo se suma un proveedor (para agentes)
     Dockerfile           la imagen, construida en GitHub (ADR-0041)
     ferrebress.container el contenedor como archivo Quadlet (ADR-0045)
     ferrebress.caddy     el bloque del sitio; dominio y puertos por variable
     env.example          nombres de las variables, sin valores
     install-common.sh    pasos comunes e idempotentes (punto 6)
     install-caddy.sh     agrega el sitio al Caddy compartido sin reemplazar su configuración (lo usa install-common.sh)
     app-user.sh          el usuario de la aplicación y cómo correr un comando como él (lo usan los scripts)
     sql.sh               una sentencia SQL sobre la base, dentro del contenedor (punto 8)
     data-copy.sh         exporta e importa los datos para mudar de máquina, sin fotos de documentos (punto 9)
     switch.sh            el despliegue (punto 5)
     webhook/             el verificador del webhook y sus unidades de systemd de usuario (punto 4)
     oracle/
       README.md          preparar, restaurar y operar este ambiente, paso a paso (para agentes)
       install.sh         lo propio de Oracle (reglas de red de la nube, firewall de la imagen de Ubuntu
                          de Oracle) y después llama a install-common.sh
       firewall.sh        abre 80 y 443 en el firewall de la imagen, agregando reglas sin reemplazar ninguna
   ```
2. **Usuario `ferrebress`** sin contraseña ni SSH, con el motor sin root (ADR-0045) y `linger` activado
   para que su servicio y su socket arranquen con la máquina. Todo lo suyo vive en su carpeta: `data/`
   (base, fotos y planillas; carpeta 700, base 600) y `env` (secretos, 600).
3. **Un contenedor** `ferrebress`, servicio de systemd del usuario, con topes para no molestar a la otra
   aplicación:
   - puerto publicado solo en `127.0.0.1`; `data/` montada; `EnvironmentFile` con `env`;
   - `Restart=on-failure`: actúa solo cuando el proceso termina con error (no es un temporizador) y evita
     que una excepción no prevista deje el local sin sistema hasta que el responsable se entere;
   - 1 CPU y 768 MB de memoria (la base y Node usan unos 150 MB; la máquina no tiene swap);
   - `NoNewPrivileges`, `DropCapability=ALL`; dentro de la imagen, usuario sin privilegios (`USER node`,
     ADR-0041);
   - registros con tope propio de unos 30 MB (ADR-0045);
   - sin actualización automática del motor (sería un temporizador).
   Dos instancias alternadas: desde producción (ADR-0021).
4. **Disparo: webhook firmado.**
   - Cuando la revisión de `main` termina bien, el workflow de despliegue (ADR-0041) manda un `POST`
     **vacío** a `/_deploy` del sitio, con una marca de tiempo y su firma HMAC-SHA256.
   - Caddy pasa `/_deploy` a un **socket de systemd del usuario** `ferrebress` (`Accept=yes`, en
     `127.0.0.1`), que arranca un **verificador chico por pedido** (Python del sistema, sin dependencias):
     nada residente, ningún bucle, ningún temporizador.
   - El verificador compara la firma en tiempo constante, rechaza marcas de más de 5 minutos y las ya
     usadas (guarda la última aceptada), responde `202` y lanza `deploy/switch.sh` **sin argumentos**.
   - El secreto vive solo en los secretos de GitHub Actions y en `env` (600).
5. **`deploy/switch.sh`** nunca toma el destino del pedido:
   - averigua el último commit de `main` (`git ls-remote` del repositorio público) y fija la imagen por
     su **digest**;
   - toma un candado (`flock`) y no corre si corrió hace menos de 60 s;
   - si `/api/health` ya informa esa versión, no hace nada;
   - baja la imagen, escribe el digest nuevo en el archivo Quadlet, reinicia el servicio
     (`systemctl --user`) y espera su salud; si no la pasa, vuelve al **digest anterior**; al final borra
     las imágenes viejas (deja la actual y la anterior);
   - **volver atrás a mano:** `switch.sh <commit>`, solo el administrador por SSH.
   Así, aunque alguien robe el secreto del webhook, solo puede volver a desplegar lo que ya está en
   `main`, como mucho una vez por minuto.
6. **Instalación y restauración:** `deploy/oracle/install.sh` llama a `deploy/install-common.sh`; los
   corre el administrador con `sudo` y son idempotentes:
   - instalan el motor si falta, crean el usuario y `linger`; instalan el archivo Quadlet y el socket del
     webhook;
   - completan **solo los valores vacíos** de `env` y nunca pisan los que existen; los secretos nuevos
     salen de `openssl rand` sin mostrarse; los archivos se escriben con `install -m 600`;
   - el dominio, los puertos y el primer correo autorizado se pasan como parámetros;
   - escriben el bloque de Caddy, corren `caddy validate` y recién entonces `caddy reload` (sin corte para
     la otra aplicación);
   - bajan la imagen de `main`, crean la base vacía con las migraciones si no existe y arrancan;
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
   | Se reinicia la máquina | El servicio arranca con ella (`linger`) |
   | Se cuelga la máquina | El responsable la reinicia desde la consola de Oracle |
   | Se pierde la máquina | El responsable crea otra, le asigna la IP reservada y sigue `deploy/oracle/README.md`; **la base y las fotos se pierden** mientras no haya respaldos (RNF-01) |
   El responsable se entera porque los dispositivos muestran «sin conexión» (ADR-0028).
10. **Capa gratuita:** la mantiene el responsable. Riesgo aceptado: Oracle puede reclamar una máquina
    gratuita que considere ociosa; no se genera carga artificial (sería un temporizador).

## Justificación
- **Seguridad:** un solo usuario por SSH (preferencia OK del responsable, no regla fija); el webhook no
  elige qué se despliega; el contenedor no tiene privilegios ni capacidades.
- **Disponibilidad:** el proceso se reinicia solo; la instalación y la restauración son el mismo script.
- **Agentes y KISS:** un solo patrón en la máquina; nada corre por reloj ni queda residente; lo del
  proveedor está separado y a la vista.
- **Convivencia (RNF-27):** usuario, motor, puertos, archivos y bloque de Caddy propios; topes de CPU,
  memoria y registros.
- **Costo:** cero; la máquina ya existe.

## Lo que se pierde
- El contenedor suma una capa frente a correr Node directo.
- Mientras sea ambiente de pruebas, cada despliegue corta unos segundos.
- Un verificador propio (unas decenas de líneas) que mantener.
- Una caída de la máquina dura hasta que el responsable se entera y actúa.
- Hasta que haya respaldos, perder la máquina es perder los datos (RNF-01).

## Se revisa si
`downtime.restore` supera la referencia de 2 h, `uptime.window` cae por fallas de la máquina, la memoria
de la máquina pasa el 70 % o `storage.used` pasa el 70 %.

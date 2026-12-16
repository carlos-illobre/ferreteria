# ADR-0032 — Servidor y despliegue: un usuario propio con contenedor sin root en la VPS compartida

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Nota (2026-12-16, aprobado por el responsable, SI):** el despliegue lo dispara un **webhook
  firmado** en lugar de un usuario SSH de GitHub; se suman el endurecimiento del contenedor, los
  detalles del script de instalación y las instrucciones de operación. Estas ideas vienen del proyecto
  anterior cancelado (se tomaron las ideas, no su texto ni sus datos).
- **Nota (2026-12-16, aprobado por el responsable):** ADR-0045 reemplaza el **motor**: Ferrebress corre
  con **Podman sin root y Quadlet**, no con Docker sin root (puntos 2, 3, 5, 6 y 9, ya escritos así). Lo
  demás de este ADR sigue igual. Pasar la otra aplicación a Podman es una decisión posterior del
  responsable, fuera de este proyecto.
- **Requerimientos relacionados:** RNF-16, RNF-17, RNF-18, RNF-24, RNF-01; ADR-0021, ADR-0031, ADR-0041, ADR-0043
- **Revisa:** ADR-0021 punto 2 (el medio: un contenedor en lugar de una unidad de systemd; la regla no
  cambia). El punto 3 (dos instancias) rige desde producción.

## Contexto
La VPS **ya existe** (RNF-24): Oracle Ampere A1 (ARM64), 2 OCPU, 12 GB de memoria sin swap, unos 190 GB
de disco, Ubuntu 24.04 LTS, **capa gratuita**, IP pública reservada. Es **compartida** con otra
aplicación y tiene su **convención**: cada aplicación corre con **su propio usuario de Linux y su propio
Docker sin root**, en un puerto local, detrás de un **Caddy compartido** que da HTTPS a todas. El acceso
de administración es privado; SSH, con **un solo usuario** administrador, clave y segundo factor.
RNF-16: restauración a mano con el script de instalación, sin vigías ni temporizadores. El ambiente
actual es **de pruebas** (RNF-18): un despliegue puede cortar unos segundos; el despliegue sin corte es
de producción (RNF-17). Supuestos (RNF-20): `uptime.window`, `downtime.restore` (referencia 2 h),
`activity.byHour`, `storage.used`.

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Cómo corre | **Contenedor sin root con usuario propio** (la convención de la máquina; el motor, Podman, lo elige ADR-0045) | Un solo patrón en la máquina: quien la opera (persona o agente) ya lo conoce; Node y sus librerías no tocan el sistema ni a la otra aplicación; la imagen es la misma en cada despliegue y al restaurar | Una capa más (imagen, `docker run`); unos 100 MB de memoria del Docker del usuario |
| | Unidades de systemd con Node instalado para el usuario | Una capa menos; registros en journald | Rompe la convención de la máquina: dos formas de operar; la versión de Node queda en la máquina |
| Imagen | **Se construye en GitHub (ARM64) y se publica en GHCR** | La VPS no compila (no le quita CPU a la otra aplicación); volver atrás es usar otra imagen | La imagen es pública, como el repositorio (no lleva secretos) |
| | Se construye en la VPS | Sin registro | Compila en la máquina compartida en horario de uso |
| Archivos del frontend | **Los sirve la propia instancia** (dentro de la imagen, ya comprimidos) | Caddy solo hace de proxy, como para la otra aplicación; cada versión trae sus archivos | Node sirve archivos estáticos (pocos y cacheados por el *service worker*) |
| | Caddy desde una carpeta del usuario | Un poco más eficiente | Caddy lee archivos de otro usuario; los archivos y la instancia se pueden desfasar |
| Instancias | **Una, mientras sea ambiente de pruebas** | Un contenedor, un puerto, un `upstream`; la mitad de memoria | Cada despliegue corta unos segundos |
| | Dos alternadas (ADR-0021 punto 3) | Sin corte | Hace falta recién en producción |
| Disparo del despliegue | **Webhook firmado** (HMAC) a un verificador que arranca solo cuando llega un pedido | Sigue «un solo usuario por SSH»; nada residente; quien robe el secreto solo puede volver a desplegar lo que ya está en `main` | Un secreto más; un script chico propio |
| | Usuario SSH de GitHub con comando forzado | Conocido | Excepción a «un solo usuario por SSH» |
| | El responsable despliega a mano | Sin piezas | Descartado por el responsable |
| | Runner propio de GitHub en la VPS | Sin SSH | En un repositorio público, código de PRs ajenos podría correr en la máquina; proceso residente |

## Decisión
1. **Carpeta `deploy/`** (regla del responsable, SI): todo lo del despliegue vive en `deploy/`, y todo
   lo propio de un proveedor, en `deploy/<proveedor>/`. Cambiar de proveedor es **agregar** una carpeta,
   sin tocar el resto. Ningún secreto ni dato que identifique la máquina (IP, nombres de host, dominio,
   usuarios de administración, puertos de otras aplicaciones): esos valores se pasan al instalar.
   ```
   deploy/
     README.md            qué es común, cómo se suma un proveedor (para agentes)
     Dockerfile           la imagen, construida en GitHub (ADR-0041)
     ferrebress.container el contenedor como archivo Quadlet de Podman (ADR-0045)
     ferrebress.caddy     el bloque del sitio; dominio y puertos por variable
     env.example          nombres de las variables, sin valores
     install-common.sh    pasos comunes e idempotentes (punto 6)
     switch.sh            el despliegue (punto 5)
     webhook/             el verificador del webhook y sus unidades de systemd de usuario (punto 4)
     oracle/
       README.md          preparar, restaurar y operar este ambiente, paso a paso (para agentes)
       install.sh         lo propio de Oracle (reglas de red de la nube, firewall de la imagen de
                          Ubuntu de Oracle) y después llama a install-common.sh
   ```
2. **Usuario `ferrebress`** sin contraseña ni SSH, con **Podman sin root** (ADR-0045) y `linger`
   activado para que su servicio y su socket arranquen con la máquina. Todo lo suyo vive en
   su carpeta: `data/` (base, fotos y planillas; carpeta 700, base 600, ADR-0021) y `env` (secretos, 600).
3. **Un contenedor** `ferrebress`, descripto en `deploy/ferrebress.container` (Quadlet): systemd lo
   convierte en un servicio del usuario. Endurecido y con topes para no molestar a la otra aplicación:
   - puerto publicado solo en `127.0.0.1`; `Restart=on-failure` (aprobado); `data/` montada;
     `EnvironmentFile` con `env`;
   - 1 CPU y 768 MB de memoria (la base y Node usan unos 150 MB; la máquina no tiene swap);
   - `NoNewPrivileges`, `DropCapability=ALL`; dentro de la imagen corre como usuario sin privilegios
     (`USER node`, ADR-0041);
   - registros con **tope propio de unos 30 MB** en un archivo del contenedor, sin tocar el journald de
     la máquina ni competir con las otras aplicaciones (ADR-0045);
   - sin la actualización automática de Podman (sería un temporizador).
   Las **dos instancias alternadas llegan con producción**, después del MVP (ADR-0021 punto 3).
4. **Disparo: webhook firmado.**
   - Cuando la revisión de `main` termina bien, el workflow de despliegue (ADR-0041) manda un `POST`
     **vacío** a `/_deploy` del sitio de Ferrebress, con una marca de tiempo y su firma HMAC-SHA256.
   - Caddy pasa `/_deploy` a un **socket de systemd del usuario** `ferrebress` (`Accept=yes`, en
     `127.0.0.1`). systemd arranca un **verificador chico por pedido** (Python del sistema, sin
     dependencias): nada residente, ningún bucle, ningún temporizador.
   - El verificador compara la firma en tiempo constante, rechaza marcas de más de 5 minutos y las ya
     usadas (guarda la última aceptada), responde `202` y lanza `deploy/switch.sh` **sin argumentos**.
   - El secreto vive solo en los secretos de GitHub Actions y en `env` (600).
5. **`deploy/switch.sh`** nunca toma el destino del pedido:
   - averigua él mismo el último commit de `main` (`git ls-remote` del repositorio público) y fija la
     imagen por su **digest**;
   - toma un candado (`flock`) y no corre si corrió hace menos de 60 s;
   - si `/api/health` ya informa esa versión, no hace nada;
   - baja la imagen con `podman pull`, escribe el digest nuevo en el archivo Quadlet, reinicia el
     servicio (`systemctl --user`) y espera su salud; si no la pasa, vuelve al **digest anterior**; al
     final borra las imágenes viejas (deja la actual y la anterior).
   - **Volver atrás a mano:** `switch.sh <commit>`, solo el administrador por SSH.
   - Por qué: aunque alguien robe el secreto del webhook, lo único que puede hacer es volver a desplegar
     lo que ya está en `main`, y como mucho una vez por minuto.
6. **Instalación y restauración:** `deploy/oracle/install.sh` (lo de Oracle) llama a
   `deploy/install-common.sh`. Los dos los corre el administrador con `sudo` y son idempotentes:
   - instalan Podman si falta, crean el usuario y `linger`; instalan el archivo Quadlet y el socket del
     webhook;
   - completan **solo los valores vacíos** de `env` y nunca pisan los que existen; los secretos nuevos
     salen de `openssl rand` sin mostrarse; los archivos se escriben con `install -m 600`;
   - el dominio, los puertos y el primer correo autorizado se pasan como parámetros (nada fijo en el
     repositorio);
   - escriben el bloque de Caddy, corren `caddy validate` y recién entonces `caddy reload` (sin corte
     para la otra aplicación);
   - bajan la imagen de `main`, crean la base vacía con las migraciones si no existe y arrancan;
   - terminan verificando `/api/health` y las cabeceras de seguridad (ADR-0043) desde afuera, y anotan
     la memoria que agrega Podman (`host.engineOverhead`).
7. **DuckDNS:** un subdominio nuevo para Ferrebress, apuntado una vez a la IP reservada. Como la IP no
   cambia, no hace falta actualizarlo (ningún temporizador).
8. **Instrucciones de operación** en `deploy/oracle/README.md`: los comandos exactos, en términos de
   SQLite, para lo que la aplicación todavía no tiene pantalla (por ejemplo, cerrar las sesiones de un
   celular perdido o desactivar un usuario), además de instalar, restaurar, volver atrás, ver los
   registros (`podman logs ferrebress`) y medir `host.engineOverhead` (Podman).
9. **Restauración** (RNF-16):
   | Falla | Quién la resuelve |
   |---|---|
   | Se cae el proceso | systemd lo vuelve a arrancar (`Restart=on-failure` del servicio Quadlet) |
   | Se reinicia la máquina | El servicio arranca con ella (`linger`) |
   | Se cuelga la máquina | El responsable la reinicia desde la consola de Oracle |
   | Se pierde la máquina | El responsable crea otra, le asigna la IP reservada y sigue `deploy/oracle/README.md`; **la base y las fotos se pierden** mientras no haya respaldos (RNF-01) |
   El responsable se entera porque los dispositivos muestran el estado «sin conexión» (ADR-0028).
10. **Capa gratuita:** el responsable la mantiene. Riesgo aceptado: Oracle puede reclamar una máquina
    gratuita que considere ociosa; no se genera carga artificial para evitarlo (sería un temporizador).

## Justificación
- **Seguridad:** un solo usuario por SSH (preferencia OK del responsable, no regla fija); el webhook no elige qué se despliega; el contenedor no tiene
  privilegios ni capacidades.
- **Agentes y KISS:** un solo patrón en la máquina; la instalación y la restauración son el mismo
  script; nada corre por reloj ni queda residente; lo del proveedor está separado y a la vista.
- **Convivencia:** usuario, Podman, puertos, archivos y bloque de Caddy propios; topes de CPU, memoria y
  registros.
- **Costo:** cero; la máquina ya existe.

## Lo que se pierde
- El contenedor suma una capa frente a correr Node directo (con Podman, sin demonio: ADR-0045).
- Mientras sea ambiente de pruebas, cada despliegue corta unos segundos.
- Un verificador propio (unas decenas de líneas) que mantener.
- Una caída de la máquina dura hasta que el responsable se entera y actúa.
- Perder la máquina, hasta que haya respaldos, es perder los datos (RNF-01).
- **Se revisa si** `downtime.restore` supera la referencia de 2 h, si `uptime.window` cae por fallas de
  la máquina, si la memoria de la máquina pasa el 70 % o si `storage.used` pasa el 70 %.

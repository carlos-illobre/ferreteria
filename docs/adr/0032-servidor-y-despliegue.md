# ADR-0032 — Servidor y despliegue: un usuario propio con Docker sin root en la VPS compartida

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-16, RNF-17, RNF-18, RNF-24, RNF-01; ADR-0021, ADR-0031, ADR-0041, ADR-0043
- **Revisa:** ADR-0021 punto 2 (el medio: un contenedor en lugar de una unidad de systemd; la regla no
  cambia). El punto 3 (dos instancias) rige desde producción.

## Contexto
La VPS **ya existe** (RNF-24): Oracle Ampere A1 (ARM64), 2 OCPU, 12 GB de memoria sin swap, unos 190 GB
de disco, Ubuntu 24.04 LTS, **capa gratuita**, IP pública reservada. Es **compartida** con otra
aplicación y tiene su **convención**: cada aplicación corre con **su propio usuario de Linux y su propio
Docker sin root**, en un puerto local, detrás de un **Caddy compartido** que da HTTPS a todas. El acceso de
administración es privado; SSH, con un solo usuario administrador, clave y segundo factor.
RNF-16: restauración a mano con el script de instalación, sin vigías ni temporizadores. El ambiente
actual es **de pruebas** (RNF-18): un despliegue puede cortar unos segundos; el despliegue sin corte es
de producción (RNF-17). Supuestos (RNF-20): `uptime.window`, `downtime.restore` (referencia 2 h),
`activity.byHour`, `storage.used`.

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Cómo corre | **Docker sin root con usuario propio** (la convención de la máquina) | Un solo patrón en la máquina: quien la opera (persona o agente) ya lo conoce; Node y sus librerías no tocan el sistema ni a la otra aplicación; la imagen es la misma en cada despliegue y al restaurar | Una capa más (imagen, `docker run`); unos 100 MB de memoria del Docker del usuario |
| | Unidades de systemd con Node instalado para el usuario | Una capa menos; registros en journald | Rompe la convención de la máquina: dos formas de operar; la versión de Node queda en la máquina |
| Imagen | **Se construye en GitHub (ARM64) y se publica en GHCR** con el commit como etiqueta | La VPS no compila (no le quita CPU a la otra aplicación); volver atrás es usar otra etiqueta | La imagen es pública, como el repositorio (no lleva secretos) |
| | Se construye en la VPS | Sin registro | Compila en la máquina compartida en horario de uso |
| Archivos del frontend | **Los sirve la propia instancia** (dentro de la imagen, ya comprimidos) | Caddy solo hace de proxy, como para la otra aplicación; cada versión trae sus archivos | Node sirve archivos estáticos (pocos y cacheados por el *service worker*) |
| | Caddy desde una carpeta del usuario | Un poco más eficiente | Caddy lee archivos de otro usuario; los archivos y la instancia se pueden desfasar |
| Instancias | **Una, mientras sea ambiente de pruebas** | Un contenedor, un puerto, un `upstream`; la mitad de memoria | Cada despliegue corta unos segundos |
| | Dos alternadas (ADR-0021 punto 3) | Sin corte | Hace falta recién en producción |
| Despliegue desde GitHub | **Usuario de despliegue con clave y comando forzado** (solo puede correr `switch.sh`) | El despliegue al aprobar un PR sigue automático (RNF-17) | Excepción a «un solo usuario por SSH»: **pendiente de decisión del responsable** |
| | El responsable despliega a mano por SSH | Sin excepción | Cada PR aprobado espera a que el responsable entre |
| | Runner propio de GitHub en la VPS | Sin SSH | En un repositorio público, código de PRs ajenos podría correr en la máquina |

## Decisión
0. **Carpeta `deploy/`** (regla del responsable, SI): todo lo del despliegue vive en `deploy/`, y todo lo
   propio de un proveedor, en `deploy/<proveedor>/`. Cambiar de proveedor es **agregar** una carpeta,
   sin tocar el resto. Ningún secreto ni dato que identifique la máquina (IP, nombres de host, usuarios
   de administración, puertos de otras aplicaciones): esos valores se pasan al instalar.
   ```
   deploy/
     README.md            qué es común, cómo se suma un proveedor (para agentes)
     Dockerfile           la imagen (ARM64 y AMD64)
     ferrebress.caddy     el bloque del sitio; dominio y puerto por variable
     env.example          nombres de las variables, sin valores
     install-common.sh    pasos comunes e idempotentes (usuario, Docker sin root, carpeta de datos,
                          env, bloque de Caddy, imagen, arranque)
     switch.sh            despliegue de una etiqueta
     oracle/
       README.md          cómo preparar y restaurar este ambiente, paso a paso (para agentes)
       install.sh         lo propio de Oracle (reglas de red de la nube, firewall de la imagen de
                          Ubuntu de Oracle) y después llama a install-common.sh
   ```
1. **Usuario `ferrebress`** sin contraseña ni SSH, con su Docker sin root (como la otra aplicación) y
   `linger` activado para que sus contenedores arranquen con la máquina. Todo lo suyo vive en su carpeta:
   `data/` (base, fotos y planillas, permisos 700 y la base 600, ADR-0021) y `env` (secretos, 600).
2. **Un contenedor** `ferrebress` en un puerto local libre, solo en `127.0.0.1`; `--restart on-failure`
   (lo mismo que `Restart=on-failure`, aprobado); `data/` montada; `--env-file env`. **Tope de
   recursos** para no molestar a la otra aplicación: 1 CPU y 768 MB de memoria (la base y Node usan unos
   150 MB; la máquina no tiene swap). Las **dos instancias alternadas llegan con producción**, después
   del MVP (ADR-0021 punto 3).
3. **Caddy compartido:** un bloque propio para el subdominio de Ferrebress, en un archivo aparte que el
   Caddyfile importa; nunca se edita el bloque de la otra aplicación. Proxy al puerto del contenedor. Se valida
   (`caddy validate`) antes de recargar (`caddy reload`, sin corte para nadie).
4. **DuckDNS:** un subdominio nuevo para Ferrebress, apuntado una vez a la IP reservada. Como la IP no
   cambia, no hace falta actualizarlo (ningún temporizador).
5. **Instalación y restauración:** `deploy/oracle/install.sh`, idempotente, que corre el administrador
   con `sudo`: abre lo necesario en el firewall de la máquina (sin quitar reglas existentes) y llama a
   `deploy/install-common.sh`, que crea el usuario y su Docker sin root, escribe el bloque de Caddy, crea
   `env` con los secretos que se le pasan, baja la imagen de `main`, crea la base vacía con las
   migraciones si no existe y arranca. El primer correo autorizado se le pasa la primera vez. Correrlo de
   nuevo no cambia nada que ya esté bien.
6. **Despliegue** (RNF-17, ADR-0041): al entrar un PR en `main`, GitHub construye la imagen ARM64 y la
   publica en GHCR. `deploy/switch.sh <etiqueta>` baja la imagen, apaga el contenedor, arranca el nuevo y espera
   su salud; si no la pasa, vuelve a arrancar la etiqueta anterior. Corte: unos segundos. Volver atrás:
   el mismo comando con una etiqueta anterior. **Quién lo corre:** GitHub entra por SSH como `ferrebress-deploy` (solo clave, comando forzado a
   `switch.sh`, sin terminal ni reenvíos), porque el usuario administrador pide segundo factor. Desplegar
   a mano queda descartado (responsable, 2026-12-16). **A revisar** al terminar el diseño de la
   arquitectura: el usuario de despliegue es una excepción a «un solo usuario por SSH».
7. **Restauración** (RNF-16):
   | Falla | Quién la resuelve |
   |---|---|
   | Se cae el proceso | Docker lo vuelve a arrancar (`on-failure`) |
   | Se reinicia la máquina | Los contenedores arrancan con ella (`linger` + política de reinicio) |
   | Se cuelga la máquina | El responsable la reinicia desde la consola de Oracle |
   | Se pierde la máquina | El responsable crea otra, le asigna la IP reservada y sigue `deploy/oracle/README.md`; **la base y las fotos se pierden** mientras no haya respaldos (RNF-01) |
   El responsable se entera porque los dispositivos muestran el estado «sin conexión» (ADR-0028).
8. **Capa gratuita:** el responsable la mantiene. Riesgo aceptado: Oracle puede reclamar una máquina
   gratuita que considere ociosa; no se genera carga artificial para evitarlo (sería un temporizador).

## Justificación
- **Agentes y KISS:** un solo patrón en la máquina; la instalación y la restauración son el mismo
  script; nada corre por reloj; lo del proveedor está separado y a la vista.
- **Convivencia:** usuario, Docker, puertos, archivos y bloque de Caddy propios; topes de CPU y memoria.
- **Costo:** cero; la máquina ya existe.

## Lo que se pierde
- Docker suma una capa y algo de memoria frente a correr Node directo.
- Mientras sea ambiente de pruebas, cada despliegue corta unos segundos.
- Una caída de la máquina dura hasta que el responsable se entera y actúa.
- Perder la máquina, hasta que haya respaldos, es perder los datos (RNF-01).
- **Se revisa si** `downtime.restore` supera la referencia de 2 h, si `uptime.window` cae por fallas de
  la máquina, si la memoria de la máquina pasa el 70 % o si `storage.used` pasa el 70 %.

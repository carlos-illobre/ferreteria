# ADR-0032 — Servidor y despliegue: un usuario propio con Docker sin root en la VPS compartida

- **Estado:** Propuesto
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-16, RNF-17, RNF-18, RNF-24, RNF-01; ADR-0021, ADR-0031, ADR-0041, ADR-0043
- **Revisa:** ADR-0021 puntos 2 y 3 (el medio: contenedores en lugar de unidades de systemd; las reglas
  no cambian)

## Contexto
La VPS **ya existe** (RNF-24): Oracle Ampere A1 (ARM64), 2 OCPU, 12 GB de memoria sin swap, unos 190 GB
de disco, Ubuntu 24.04 LTS, **capa gratuita**, IP pública reservada. Es **compartida** con otra
aplicación y tiene su **convención**: cada aplicación corre con **su propio usuario de Linux y su propio
Docker sin root**, en un puerto local, detrás de un **Caddy compartido** que da HTTPS a todas. El acceso de
administración es privado; SSH, con un solo usuario administrador, clave y segundo factor.
RNF-16: restauración a mano con el script de instalación, sin vigías ni temporizadores. RNF-17:
despliegue sin corte. Supuestos (RNF-20): `uptime.window`, `downtime.restore` (referencia 2 h),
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
| Despliegue desde GitHub | **Usuario de despliegue con clave y comando forzado** (solo puede correr `switch.sh`) | El despliegue al aprobar un PR sigue automático (RNF-17) | Excepción a «un solo usuario por SSH»: **la decide el responsable** |
| | El responsable despliega a mano por SSH | Sin excepción | Cada PR aprobado espera a que el responsable entre |
| | Runner propio de GitHub en la VPS | Sin SSH | En un repositorio público, código de PRs ajenos podría correr en la máquina |

## Decisión
1. **Usuario `ferrebress`** sin contraseña ni SSH, con su Docker sin root (como la otra aplicación) y
   `linger` activado para que sus contenedores arranquen con la máquina. Todo lo suyo vive en su carpeta:
   `data/` (base, fotos y planillas, permisos 700 y la base 600, ADR-0021) y `env` (secretos, 600).
2. **Dos contenedores alternados** `ferrebress-a` y `ferrebress-b` (ADR-0021), en dos puertos locales
   libres, solo en `127.0.0.1`; `--restart on-failure` (lo mismo que `Restart=on-failure`, aprobado);
   `data/` montada; `--env-file env`. **Tope de recursos** para no molestar a la otra aplicación: cada
   contenedor, 1 CPU y 768 MB de memoria (la base y Node usan unos 150 MB; la máquina no tiene swap).
3. **Caddy compartido:** un bloque propio para el subdominio de Ferrebress, en un archivo aparte que el
   Caddyfile importa; nunca se edita el bloque de la otra aplicación. Proxy a los dos puertos con chequeo
   de salud en `/api/health` y reintento de hasta 5 s durante el cambio. Se valida
   (`caddy validate`) antes de recargar (`caddy reload`, sin corte para nadie).
4. **DuckDNS:** un subdominio nuevo para Ferrebress, apuntado una vez a la IP reservada. Como la IP no
   cambia, no hace falta actualizarlo (ningún temporizador).
5. **Instalación y restauración:** un único script idempotente `deploy/install.sh` que corre el
   administrador con `sudo`: crea el usuario y su Docker sin root, escribe el bloque de Caddy, crea
   `env` con los secretos que se le pasan, baja la imagen de `main`, crea la base vacía con las
   migraciones si no existe y arranca. El primer correo autorizado se le pasa la primera vez. Correrlo de
   nuevo no cambia nada que ya esté bien.
6. **Despliegue** (RNF-17, ADR-0041): al entrar un PR en `main`, GitHub construye la imagen ARM64, la
   publica en GHCR y entra por SSH como `ferrebress-deploy` (solo clave, comando forzado a `switch.sh
   <etiqueta>`, sin terminal ni reenvíos). `switch.sh` arranca el contenedor apagado con la etiqueta
   nueva, espera su salud y apaga el viejo. Volver atrás: el mismo comando con una etiqueta anterior.
7. **Restauración** (RNF-16):
   | Falla | Quién la resuelve |
   |---|---|
   | Se cae el proceso | Docker lo vuelve a arrancar (`on-failure`) |
   | Se reinicia la máquina | Los contenedores arrancan con ella (`linger` + política de reinicio) |
   | Se cuelga la máquina | El responsable la reinicia desde la consola de Oracle |
   | Se pierde la máquina | El responsable crea otra, le asigna la IP reservada y corre `deploy/install.sh`; **la base y las fotos se pierden** mientras no haya respaldos (RNF-01) |
   El responsable se entera porque los dispositivos muestran el estado «sin conexión» (ADR-0028).
8. **Capa gratuita:** el responsable la mantiene. Riesgo aceptado: Oracle puede reclamar una máquina
   gratuita que considere ociosa; no se genera carga artificial para evitarlo (sería un temporizador).

## Justificación
- **Agentes y KISS:** un solo patrón en la máquina; la instalación y la restauración son el mismo
  script; nada corre por reloj.
- **Convivencia:** usuario, Docker, puertos, archivos y bloque de Caddy propios; topes de CPU y memoria.
- **Costo:** cero; la máquina ya existe.

## Lo que se pierde
- Docker suma una capa y algo de memoria frente a correr Node directo.
- Una caída de la máquina dura hasta que el responsable se entera y actúa.
- Perder la máquina, hasta que haya respaldos, es perder los datos (RNF-01).
- **Se revisa si** `downtime.restore` supera la referencia de 2 h, si `uptime.window` cae por fallas de
  la máquina, si la memoria de la máquina pasa el 70 % o si `storage.used` pasa el 70 %.

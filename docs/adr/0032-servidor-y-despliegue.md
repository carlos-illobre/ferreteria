# ADR-0032 — Servidor y despliegue: una VPS de Oracle reconstruible, Caddy, dos instancias y un vigía externo

- **Estado:** Propuesto
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-16, RNF-17, RNF-18, RNF-24, RNF-01; ADR-0021, ADR-0031

## Contexto
RNF-16 pide un solo servidor con **restauración automática** (como mucho 2 h por caída, en otra máquina
si hace falta); RNF-17, desplegar dentro de la ventana **sin corte**. ADR-0021 ya fijó la base, su
réplica y las dos instancias alternadas. Falta: la máquina, el sistema, el proxy, cómo se instala y
**quién detecta una máquina perdida y crea otra**. Supuestos (RNF-20): `uptime.window`,
`downtime.restore` ≤ 2 h, `activity.byHour`.

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Máquina | **Oracle Ampere A1 (ARM) de la capa gratuita** | Gratis; 2 núcleos y 12 GB sobran | A veces Oracle no tiene capacidad ARM para crear una máquina nueva |
| | Oracle AMD micro gratuita | Gratis | 1 GB de memoria: justo |
| | VPS paga en otro proveedor | Más previsible | Costo; el resto del sistema está en Oracle |
| Cuenta de Oracle | **Pago por uso** (sigue gratis dentro de lo gratuito) | Oracle no reclama máquinas inactivas de cuentas pagas; permite una forma paga si falta capacidad gratuita | Hay que cargar una tarjeta; con una alerta de presupuesto en USD 1 |
| | Solo capa gratuita | Sin tarjeta | Oracle puede reclamar máquinas «ociosas» (la nuestra usa poca CPU) |
| Proxy | **Caddy** | HTTPS automático; sirve archivos ya comprimidos; balancea dos instancias con chequeo de salud; configuración de pocas líneas | Menos conocido que nginx |
| | nginx + certbot | Muy conocido | Dos piezas para HTTPS; configuración más larga |
| Procesos | **systemd** (sin contenedores) | Viene con el sistema; reinicia solo; registros en journald | El entorno depende del script de instalación |
| | Docker Compose | Entorno empaquetado | Una capa más que mantener y leer; más memoria |
| Vigía de caídas | **Workflow programado de GitHub Actions cada 5 min** | Fuera de Oracle (ve la caída de la máquina); ya se usa GitHub; sin costo | Las ejecuciones programadas se pueden atrasar unos minutos |
| | Monitoreo + funciones de Oracle | Todo dentro de Oracle | Más piezas de Oracle; no detecta si la cuenta entera falla |
| | Segundo servidor siempre encendido | Vuelta en segundos | Duplica costo y operación |

## Decisión
1. **Máquina:** Oracle **Ampere A1** (ARM), Ubuntu LTS, **IP pública reservada** (sobrevive a cambiar la
   máquina, así el DNS no cambia). Cuenta en **pago por uso** con alerta de presupuesto (a confirmar por
   el responsable).
2. **Instalación reproducible:** un único script idempotente `deploy/install.sh` (lo corre `cloud-init`
   al crear la máquina) que instala Node, Caddy y Litestream, crea el usuario del servicio, **restaura la
   base desde la réplica si no hay base local** (ADR-0021), baja los archivos del respaldo, carga los
   secretos y arranca todo. El primer correo autorizado se pasa al script la primera vez.
3. **Caddy** sirve `dist/frontend` (brotli ya comprimido) y pasa `/api` a las dos instancias
   `ferrebress@a` y `ferrebress@b` (systemd), con chequeo de salud en `/api/health` y reintento de hasta
   5 s durante el cambio.
4. **Despliegue** (RNF-17): al aprobarse un PR en `main`, GitHub Actions compila, sube el build por SSH
   (usuario de despliegue limitado) y corre `deploy/switch.sh`: arranca la instancia apagada con la
   versión nueva, espera su salud y apaga la vieja (ADR-0021). Una migración marcada como destructiva no
   se despliega dentro de la ventana: el workflow se detiene y se vuelve a correr a mano después de las
   18.
5. **Restauración automática por niveles** (RNF-16):
   | Falla | Quién la resuelve | Tiempo |
   |---|---|---|
   | Se cae el proceso | systemd lo reinicia | segundos |
   | Se cuelga la máquina o falla su hardware | Oracle la reinicia (recuperación de la instancia) | minutos |
   | La máquina no responde | El **vigía** (GitHub Actions cada 5 min) pide `/api/health`; a los 3 fallos seguidos (unos 15 min) reinicia la máquina con la CLI de Oracle y avisa por correo | ~20 min |
   | Sigue sin responder | El vigía crea **una máquina nueva** con el script de instalación (si no hay capacidad ARM, prueba una forma AMD), le pasa la IP reservada y borra la vieja | ~45 min |
   El vigía mide `downtime.restore` desde afuera y deja todo escrito en el registro del workflow.
6. **Secretos** (Google, IA, Litestream, GitHub, correo) como secretos de GitHub Actions; se escriben en
   `/etc/ferrebress/env` (permisos 600) al instalar o desplegar. Nunca en el repositorio.
7. **Correo de avisos** al responsable desde el vigía y desde el servidor (los detalles en el ADR de
   observabilidad).

## Justificación
- **Disponibilidad:** cada nivel de falla tiene quién la resuelve sin intervención; el peor caso entra
  en las 2 h.
- **Costo:** cero con la capa gratuita; la cuenta paga solo evita reclamos y abre una salida si falta
  capacidad.
- **Agentes y KISS:** la máquina se describe entera en dos scripts del repositorio; sin contenedores ni
  orquestadores.

## Lo que se pierde
- Una caída de la máquina tarda de 20 a 45 minutos en volver (no segundos).
- El vigía depende de GitHub; si GitHub falla a la vez que la máquina, la vuelta espera.
- **Se revisa si** `downtime.restore` > 2 h o si `uptime.window` cae por fallas de la máquina.

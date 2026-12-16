# ADR-0032 — Servidor y despliegue: la VPS de Oracle existente, Caddy, dos instancias y restauración a mano

- **Estado:** Propuesto
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-16, RNF-17, RNF-18, RNF-24, RNF-01; ADR-0021, ADR-0031

## Contexto
La VPS de Oracle **ya existe** (sus datos se piden en Q-92). RNF-16: un solo servidor; si se cae la
máquina, **el responsable la restaura a mano** con el script de instalación; no hay vigías ni
temporizadores. RNF-17: desplegar dentro de la ventana **sin corte**. ADR-0021 ya fijó la base, el
reinicio del proceso por systemd y las dos instancias alternadas. Falta: el sistema, el proxy, cómo se
instala y cómo se restaura. Supuestos (RNF-20): `uptime.window`, `downtime.restore` (referencia 2 h),
`activity.byHour`.

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Proxy | **Caddy** | HTTPS automático; sirve archivos ya comprimidos; balancea dos instancias con chequeo de salud; configuración de pocas líneas | Menos conocido que nginx |
| | nginx + certbot | Muy conocido | Dos piezas para HTTPS; configuración más larga |
| Procesos | **systemd** (sin contenedores) | Viene con el sistema; `Restart=on-failure` (ADR-0021); registros en journald | El entorno depende del script de instalación |
| | Docker Compose | Entorno empaquetado | Una capa más que mantener y leer; más memoria |
| Restauración de la máquina | **A mano, con un script idempotente** | Sin piezas que vigilen; el mismo script instala y restaura | La vuelta depende de que el responsable se entere y lo corra |
| | Vigía externo que reinicia o recrea la máquina | Vuelve sin intervención | Un trabajo programado cada pocos minutos y credenciales de Oracle fuera del servidor; descartado por RNF-16 |
| | Segundo servidor siempre encendido | Vuelta en segundos | Duplica costo y operación |

## Decisión
1. **Máquina:** la VPS existente. El script se ajusta a su arquitectura (ARM o AMD) y a su sistema
   (Q-92). Si la cuenta es solo de capa gratuita, Oracle puede reclamar máquinas «ociosas»: se
   recomienda **pago por uso** con alerta de presupuesto en USD 1 (sigue gratis dentro de lo gratuito);
   lo decide el responsable en Q-92. **IP pública reservada**, para que DuckDNS no cambie si se recrea
   la máquina.
2. **Instalación reproducible:** un único script idempotente `deploy/install.sh`, que se corre a mano
   por SSH: instala Node y Caddy, crea el usuario del servicio y las dos instancias, escribe los
   secretos en `/etc/ferrebress/env` (permisos 600), crea la base vacía con las migraciones si no
   existe y arranca todo. El primer correo autorizado se le pasa la primera vez. Correrlo de nuevo no
   cambia nada que ya esté bien.
3. **Caddy** sirve `dist/frontend` (brotli ya comprimido) y pasa `/api` a `ferrebress@a` y
   `ferrebress@b` (systemd), con chequeo de salud en `/api/health` y reintento de hasta 5 s durante el
   cambio de instancia.
4. **Despliegue** (RNF-17): al aprobarse un PR en `main`, GitHub Actions compila, sube el build por SSH
   (usuario de despliegue limitado) y corre `deploy/switch.sh`: arranca la instancia apagada con la
   versión nueva, espera su salud y apaga la vieja (ADR-0021). Una migración marcada como destructiva no
   se despliega dentro de la ventana: el workflow se detiene y se vuelve a correr a mano después de las
   18.
5. **Restauración** (RNF-16):
   | Falla | Quién la resuelve |
   |---|---|
   | Se cae el proceso | systemd lo vuelve a arrancar (ADR-0021) |
   | Se cuelga la máquina | El responsable la reinicia desde la consola de Oracle |
   | Se pierde la máquina | El responsable crea otra, le asigna la IP reservada y corre `deploy/install.sh`; **la base y las fotos se pierden** mientras no haya respaldos (RNF-01) |
   El responsable se entera porque los dispositivos muestran el estado «sin conexión» (ADR-0028).
   `downtime.restore` se mide como dice ADR-0024.
6. **Secretos** (Google, IA, GitHub, correo) como secretos de GitHub Actions; se escriben en
   `/etc/ferrebress/env` al instalar o desplegar. Nunca en el repositorio.

## Justificación
- **KISS y RNF-16:** nada corre por reloj; la máquina se describe entera en dos scripts del
  repositorio; sin contenedores, orquestadores ni vigías.
- **Agentes:** instalar y restaurar son el mismo script, que se lee de arriba abajo.
- **Costo:** cero dentro de la capa gratuita de Oracle.

## Lo que se pierde
- Una caída de la máquina dura hasta que el responsable se entera y actúa; fuera de su horario, más.
- Perder la máquina, hasta que haya respaldos, es perder los datos (riesgo aceptado en RNF-01).
- **Se revisa si** `downtime.restore` supera la referencia de 2 h o si `uptime.window` cae por fallas de
  la máquina.

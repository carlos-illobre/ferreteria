# ADR-0042 — Observabilidad y alertas: registros en journald, errores del navegador y correo por Gmail

- **Estado:** Propuesto
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-14, RNF-16, RNF-23, RNF-24; ADR-0024, ADR-0032

## Contexto
Hace falta saber qué falló (servidor y navegador) y avisar al responsable **por correo** (RNF-24)
cuando algo pide su atención. Sin temporizadores ni servicios de monitoreo (RNF-16). Las métricas de
los supuestos ya están en ADR-0024.

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Registros | **JSON por línea a la salida estándar → journald** | Viene con systemd; rota por tamaño, sin reloj | Se consulta por SSH |
| | Servicio externo (Sentry, Grafana Cloud) | Pantallas y búsqueda | Otro proveedor; datos fuera |
| Errores del navegador | **Viajan en el pedido siguiente**, como las muestras de ADR-0024 | Sin pedidos extra | Un error que impide todo pedido no llega |
| | Un `POST` por error | Llega enseguida | Pedidos extra |
| Correo | **SMTP de Gmail con contraseña de aplicación** de una cuenta del responsable | Gratis; llega seguro a su propia casilla; sin DNS que configurar | Depende de una cuenta de Google y de su contraseña de aplicación |
| | Oracle Email Delivery | Dentro de Oracle | Pide registros DNS (DKIM) que DuckDNS no permite: los correos pueden caer en spam |
| | Servicio de correo transaccional | Simple | Otro proveedor y otra cuenta |

## Decisión
1. **Registros:** una función `log(level, event, data)` en `src/backend/lib/log.ts`, JSON por línea;
   nunca datos personales ni secretos (solo ids). journald con tope de 200 MB (rota por tamaño).
2. **Errores del navegador:** `error` y `unhandledrejection` se guardan en el dispositivo (los últimos
   10, con la pila recortada) y viajan en el próximo pedido junto con las muestras (ADR-0024); el servidor los registra.
3. **Alertas por correo** (`src/backend/alerts/`), cada una una vez por día y por tipo (tabla
   `alert_sent`):
   - el servidor arrancó sin apagado previo (se había caído);
   - un error no previsto en el servidor o en el navegador;
   - gasto de IA al 80 % (RNF-23);
   - disco al 70 % (`storage.used`);
   - una tarea diaria que falla (ADR-0037).
   Los despliegues fallidos los avisa GitHub.
4. **Correo:** SMTP de Gmail (`nodemailer`, MIT) con una contraseña de aplicación guardada como secreto
   (ADR-0032), desde y hacia la casilla del responsable. Se recomienda una cuenta de Google dedicada.

## Justificación
- **KISS:** journald y un módulo de alertas; ningún servicio nuevo.
- **Batería y datos:** los errores del navegador no hacen pedidos propios.
- **RNF-24:** el aviso llega a la casilla del responsable.

## Lo que se pierde
- Con la máquina caída no hay aviso por correo: el responsable se entera por los dispositivos (ADR-0032).
- **Se revisa si** se pierden errores del navegador que impiden todo pedido.

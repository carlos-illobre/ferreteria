# ADR-0021 — Base de datos SQLite con replicación continua y restauración automática

- **Estado:** Propuesto
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-01, RNF-10, RNF-11, RNF-16, RNF-17, RNF-24

## Contexto
Hay que elegir dónde se guardan los datos. Lo que pide la especificación:
- **Durabilidad** (RNF-01): pérdida máxima de 1 minuto; respaldos diarios (30 días), mensuales (12
  meses) y anuales (para siempre).
- **Disponibilidad** (RNF-16): en la ventana de servicio (lunes a viernes, 8 a 18), un solo
  servidor con **restauración automática**, como mucho 2 horas por caída.
- **Despliegues sin corte** dentro de la ventana (RNF-17).
- **Costo** (RNF-24): Oracle por defecto; un servicio pago o de otro proveedor se acepta si un ADR lo
  justifica.

Supuestos (RNF-20): `devices.concurrent` = 2, `sales.perDay` = 50 con 7 renglones,
`products.total` ≤ 50.000, `time.server` p95 < 0,2 s, `uptime.window` medido (sin objetivo fijo),
`downtime.restore` ≤ 2 h, `backup.lag` ≤ 1 min.

La disponibilidad depende sobre todo de la **máquina**, no del motor de base: con un solo servidor,
SQLite o PostgreSQL en esa máquina se caen juntos con ella. Lo que cambia entre motores es cuánto
cuesta **replicar, restaurar y desplegar** sin cortes.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **SQLite (WAL) + replicación continua (Litestream) a Object Storage** | Un archivo dentro del proceso: nada que instalar ni vigilar; consultas en microsegundos; la réplica va atrasada segundos; restaurar es bajar un archivo (minutos con una base de cientos de MB); base en memoria para las pruebas | Un solo escritor a la vez; sin réplica de lectura en caliente; dos procesos sobre el archivo solo en la misma máquina |
| PostgreSQL en la misma VPS | Muchos escritores; réplicas; herramientas maduras de respaldo (pgBackRest, WAL-G) | Otro servicio que instalar, actualizar, vigilar y restaurar; **la misma disponibilidad** (cae con la máquina); restaurar lleva más pasos |
| PostgreSQL administrado (Oracle, u otro proveedor) con alta disponibilidad | La base se recupera sola en otra máquina | La aplicación sigue en un solo servidor: la disponibilidad total no mejora sin duplicar también la aplicación; costo mensual; latencia de red en cada consulta; otra cuenta y otras credenciales |
| Dos servidores con réplica en caliente | Sobrevive a la caída de una máquina en segundos | Duplica costo y operación para 2 dispositivos; las 2 horas toleradas no lo justifican |

## Decisión
1. **Motor:** SQLite en modo WAL, un archivo en el disco de la VPS, abierto solo por el backend.
   Configuración fija en un solo lugar (`src/backend/db/`):
   - `synchronous=FULL`: cada transacción confirmada queda escrita en disco antes de responder; un
     corte de luz no pierde ventas confirmadas;
   - `foreign_keys=ON`, `busy_timeout` de unos segundos;
   - toda operación que toca varias tablas (cobrar: venta + stock + anomalías) va en **una transacción**.
2. **Replicación continua:** Litestream copia el WAL a **Oracle Object Storage** (API compatible con
   S3) cada pocos segundos. Cumple la pérdida máxima de 1 minuto con margen. Mide `backup.lag`.
3. **Respaldos:** una instantánea diaria, mensual y anual con la retención de RNF-01, en Object Storage
   (reglas de ciclo de vida del bucket para borrar lo vencido).
4. **Prueba de restauración diaria y automática:** cada noche el servidor restaura la réplica en un
   archivo aparte, corre `PRAGMA integrity_check` y compara cantidades de filas con la base viva.
   Guarda el resultado y la duración (`backup.restoreTest`); si falla, avisa por correo (RNF-24).
5. **Restauración automática** (RNF-16), por niveles:
   - el proceso se cae → `systemd` lo reinicia en segundos;
   - la máquina se cuelga o falla su hardware → Oracle la reinicia (recuperación automática de la
     instancia); el archivo sigue en su disco;
   - la máquina o su disco se pierden → se crea una máquina nueva desde la plantilla de instalación y
     el arranque corre `litestream restore` antes de abrir el servicio. Quién detecta la caída y crea la
     máquina se decide en el ADR de servidor y despliegue. La base tarda minutos en volver.
6. **Despliegue sin corte** (RNF-17): dos instancias del backend alternan (`ferrebress@a`,
   `ferrebress@b`) detrás del proxy. Se arranca la nueva, se espera su chequeo de salud, el proxy le
   pasa el tráfico y se apaga la vieja. Durante unos segundos las dos abren el mismo archivo: SQLite lo
   permite en la misma máquina, y las escrituras se ponen en fila con `busy_timeout`.
   - Por eso, **dentro de la ventana solo entran migraciones que agregan** (tablas, columnas con valor
     por defecto, índices) y que la versión vieja tolera. Las que borran, renombran o reescriben datos
     van fuera de la ventana. La regla va a `src/CONVENTIONS.md` y la verifica una prueba que rechaza
     `DROP`/`RENAME` en las migraciones nuevas salvo marca explícita.
7. **Seguridad del archivo:** dueño y permisos solo del usuario del servicio (600); los discos y Object
   Storage de Oracle están cifrados por defecto; Litestream entra al bucket con una credencial que solo
   puede escribir en ese bucket.

## Justificación
- **Durabilidad:** `synchronous=FULL` + réplica cada pocos segundos + instantáneas + restauración
  probada **todos los días**. Un respaldo que no se prueba no cuenta.
- **Disponibilidad:** el motor no es el límite (lo es la máquina). SQLite hace que restaurar sea bajar un
  archivo: entra de sobra en las 2 horas, sin servicios extra.
- **Rendimiento:** consultas sin red; con 50 ventas por día la base está ociosa.
- **Agentes y KISS:** nada que configurar fuera del repo; pruebas con base en memoria; un solo
  dialecto; la regla de migraciones la verifica una prueba.
- **Costo:** Object Storage de Oracle; sin base administrada paga.

## Lo que se pierde
- Un solo escritor: con 2 dispositivos no se nota.
- No hay réplica en caliente: si se pierde la máquina, la vuelta tarda minutos, no segundos (entra en
  RNF-16).
- Las migraciones que borran o renombran esperan a la noche.
- **Riesgo que sigue abierto:** réplica e instantáneas viven en la misma cuenta de Oracle; si la cuenta
  se cierra, se pierde todo junto. RNF-24 ya permite otro proveedor: **se revisa antes de pasar a
  producción** en el ADR de respaldos (Q-89).
- **Se revisa si:** `devices.concurrent` > 10, `sales.perDay` > 500 de promedio mensual,
  `products.total` > 100.000, `time.server` p95 > 0,2 s por causa de la base, `uptime.window` cae dos meses
  seguidos o `downtime.restore` > 2 h por causa de la restauración, o `backup.restoreTest` falla o tarda más de
  30 minutos.

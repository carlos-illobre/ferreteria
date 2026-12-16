# ADR-0021 — Base de datos SQLite

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-01, RNF-10, RNF-11, RNF-16, RNF-17, RNF-18, RNF-24, RNF-26

## Contexto
- **Durabilidad** (RNF-01): una venta confirmada no se pierde. Los respaldos se deciden al terminar el
  MVP; hasta entonces no hay.
- **Disponibilidad** (RNF-16): un solo servidor en la ventana de servicio; si se cae, se restaura a mano
  (`downtime.restore`). Con un solo servidor la disponibilidad depende de la máquina, no del motor.
- **Despliegue sin corte** en producción (RNF-17); hoy es un ambiente de pruebas (RNF-18).
- **Pasar a PostgreSQL rápido y sin riesgos** (RNF-26, reglas en ADR-0022).

Supuestos (RNF-20): `devices.concurrent` = 2, `sales.perDay` = 50 con 7 renglones, `products.total`
≤ 50.000, `time.server` p95 < 0,2 s, `uptime.window`, `downtime.restore`.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **SQLite (WAL)** | Un archivo dentro del proceso: nada que instalar, actualizar ni vigilar; consultas en microsegundos; restaurar o copiar es mover un archivo; base en memoria para las pruebas | Un solo escritor a la vez; dos procesos sobre el archivo solo en la misma máquina |
| PostgreSQL en la misma VPS | Muchos escritores; herramientas maduras | Otro servicio que instalar, actualizar, vigilar y restaurar a mano; la misma disponibilidad |
| PostgreSQL administrado | La base se recupera sola | La aplicación sigue en un solo servidor; costo mensual; latencia de red en cada consulta |

## Decisión
1. **Motor:** SQLite en modo WAL, un archivo en el disco de la VPS, abierto solo por el backend.
   Configuración en el único módulo no portable (`src/backend/db/dialect.ts`, ADR-0022):
   - `synchronous=FULL`: cada transacción confirmada queda en disco antes de responder;
   - `foreign_keys=ON`, `busy_timeout` de unos segundos;
   - toda operación que toca varias tablas (cobrar: venta + stock + anomalías) va en **una transacción**.
2. **Caídas:** el proceso lo vuelve a arrancar su servicio; la máquina se restaura a mano (ADR-0032).
3. **Instancias:** hoy una; un despliegue corta unos segundos. **Desde producción:** dos instancias
   alternan (`ferrebress@a`, `ferrebress@b`) detrás del proxy: arranca la nueva, pasa su chequeo de
   salud, recibe el tráfico y se apaga la vieja. Durante unos segundos las dos abren el mismo archivo
   (SQLite lo permite en la misma máquina; las escrituras se ponen en fila con `busy_timeout`). Por eso,
   en producción, **dentro de la ventana solo entran migraciones que agregan** (tablas, columnas con
   valor por defecto, índices) y que la versión vieja tolera; las que borran, renombran o reescriben
   datos van fuera de la ventana. La regla va a `src/CONVENTIONS.md` y la verifica un chequeo estático que
   rechaza `dropTable`, `dropColumn`, `renameTo` y `renameColumn` en las migraciones nuevas salvo marca
   explícita.
4. **Portabilidad** (RNF-26): los PRAGMA, `BEGIN IMMEDIATE` y la conversión de tipos viven en
   `dialect.ts`; nada se filtra a los casos de uso (ADR-0022).
5. **Seguridad del archivo:** dueño y permisos solo del usuario del servicio (600).
6. **Respaldos:** se deciden al terminar el MVP. La base es un solo archivo en WAL, que se puede
   replicar o copiar en caliente sin detener el servicio.

## Justificación
- **Seguridad y disponibilidad:** `synchronous=FULL` + transacciones; el motor no es el límite de
  disponibilidad, y restaurar es copiar un archivo.
- **Velocidad:** consultas sin red; con 50 ventas por día la base está ociosa.
- **Agentes y KISS:** nada que configurar fuera del repo; pruebas con base en memoria; la regla de
  migraciones la verifica una herramienta.
- **Memoria, CPU y costo:** sin servidor de base aparte.

## Lo que se pierde
- Un solo escritor: con 2 dispositivos no se nota.
- Hasta que haya respaldos, perder el disco de la VPS es perder los datos; se acepta porque no hay
  producción (RNF-18).
- En producción, las migraciones que borran o renombran esperan a después de las 18.

## Se revisa si
`devices.concurrent` > 10, `sales.perDay` > 500 de promedio mensual, `products.total` > 100.000 o
`time.server` p95 > 0,2 s por causa de la base.

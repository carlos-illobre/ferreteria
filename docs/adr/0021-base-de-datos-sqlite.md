# ADR-0021 — Base de datos SQLite

- **Estado:** Aceptado (arquitectura)
- **Nota (2026-12-16, decisión del responsable):** el ambiente actual es de pruebas. El punto 3 (dos
  instancias alternadas, despliegue sin corte y migraciones solo aditivas en la ventana, con su
  chequeo) rige **desde producción, después del MVP**. Hasta entonces hay una sola instancia y un
  despliegue corta unos segundos (ADR-0032).
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-01, RNF-10, RNF-11, RNF-16, RNF-17, RNF-24, RNF-26

## Contexto
Hay que elegir dónde se guardan los datos. Lo que pide la especificación:
- **Durabilidad** (RNF-01): una venta confirmada no se pierde. Los **respaldos se definen al terminar el
  MVP**, antes de producción; hasta entonces no hay.
- **Disponibilidad** (RNF-16): un solo servidor en la ventana de servicio (lunes a viernes, 8 a 18); si
  se cae, el responsable lo restaura **a mano**; se mide cuánto tarda (`downtime.restore`).
- **Despliegues sin corte** dentro de la ventana (RNF-17).
- **Pasar a PostgreSQL rápido y sin riesgos** (RNF-26, reglas en ADR-0022).

Supuestos (RNF-20): `devices.concurrent` = 2, `sales.perDay` = 50 con 7 renglones,
`products.total` ≤ 50.000, `time.server` p95 < 0,2 s, `uptime.window`, `downtime.restore`.

Con un solo servidor, la disponibilidad depende de la **máquina**, no del motor: SQLite o PostgreSQL en
esa máquina se caen juntos con ella.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **SQLite (WAL)** | Un archivo dentro del proceso: nada que instalar, actualizar ni vigilar; consultas en microsegundos; restaurar o copiar es mover un archivo; base en memoria para las pruebas | Un solo escritor a la vez; dos procesos sobre el archivo solo en la misma máquina |
| PostgreSQL en la misma VPS | Muchos escritores; herramientas maduras | Otro servicio que instalar, actualizar, vigilar y restaurar a mano; **la misma disponibilidad** |
| PostgreSQL administrado | La base se recupera sola | La aplicación sigue en un solo servidor; costo mensual; latencia de red en cada consulta |

## Decisión
1. **Motor:** SQLite en modo WAL, un archivo en el disco de la VPS, abierto solo por el backend.
   Configuración fija en el único módulo no portable (`src/backend/db/dialect.ts`, ADR-0022):
   - `synchronous=FULL`: cada transacción confirmada queda escrita en disco antes de responder; un
     corte de luz no pierde ventas confirmadas;
   - `foreign_keys=ON`, `busy_timeout` de unos segundos;
   - toda operación que toca varias tablas (cobrar: venta + stock + anomalías) va en **una transacción**.
2. **Si el proceso se cae**, `systemd` lo vuelve a arrancar (`Restart=on-failure`). No es un
   temporizador: actúa solo cuando el proceso termina con error, y evita que una excepción no prevista
   deje el local sin sistema hasta que el responsable se entere (aprobado por el responsable). **Si se cae la máquina**, el responsable
   la restaura a mano con el script de instalación (ADR-0032).
3. **Despliegue sin corte** (RNF-17): dos instancias del backend alternan (`ferrebress@a`,
   `ferrebress@b`) detrás del proxy. Se arranca la nueva, se espera su chequeo de salud, el proxy le
   pasa el tráfico y se apaga la vieja. Durante unos segundos las dos abren el mismo archivo: SQLite lo
   permite en la misma máquina, y las escrituras se ponen en fila con `busy_timeout`.
   - Por eso, **dentro de la ventana solo entran migraciones que agregan** (tablas, columnas con valor
     por defecto, índices) y que la versión vieja tolera. Las que borran, renombran o reescriben datos
     van fuera de la ventana. La regla va a `src/CONVENTIONS.md` y la verifica un chequeo estático que
     rechaza `dropTable`, `dropColumn`, `renameTo` y `renameColumn` en las migraciones nuevas salvo
     marca explícita.
4. **Portabilidad a PostgreSQL** (RNF-26): nada de lo anterior se filtra al código de los casos de uso.
   Los PRAGMA, `BEGIN IMMEDIATE` y la conversión de tipos viven en `dialect.ts`. Las reglas están en
   ADR-0022.
5. **Seguridad del archivo:** dueño y permisos solo del usuario del servicio (600).
6. **Respaldos: se deciden al terminar el MVP** (RNF-01). Lo que este ADR deja listo para entonces: la
   base es un solo archivo en WAL, que se puede replicar o copiar en caliente sin detener el servicio.

## Justificación
- **Durabilidad:** `synchronous=FULL` + transacciones; lo demás llega con los respaldos.
- **Disponibilidad:** el motor no es el límite; con SQLite, restaurar a mano es copiar un archivo.
- **Rendimiento:** consultas sin red; con 50 ventas por día la base está ociosa.
- **Agentes y KISS:** nada que configurar fuera del repo; pruebas con base en memoria; un solo
  dialecto; la regla de migraciones la verifica una herramienta.
- **Migración futura:** si algún umbral pide PostgreSQL, las consultas y las migraciones ya siguen las
  reglas de ADR-0022.
- **Costo:** cero.

## Lo que se pierde
- Un solo escritor: con 2 dispositivos no se nota.
- **Hasta que haya respaldos**, si se pierde el disco de la VPS se pierden los datos. Se acepta porque no
  hay producción (RNF-18).
- Las migraciones que borran o renombran esperan a después de las 18.
- **Se revisa si:** `devices.concurrent` > 10, `sales.perDay` > 500 de promedio mensual,
  `products.total` > 100.000 o `time.server` p95 > 0,2 s por causa de la base.

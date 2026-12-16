# ADR-0021 — Base de datos SQLite

- **Estado:** Propuesto
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-01, RNF-10, RNF-11, RNF-16, RNF-24

## Contexto
Hay que elegir dónde se guardan los datos. Supuestos (RNF-20): `devices.concurrent` = 2,
`sales.perDay` = 50 con 7 renglones, `products.total` ≤ 50.000, `time.server` p95 < 0,2 s,
pérdida máxima de 1 minuto (RNF-01). Todo en una sola VPS de Oracle (RNF-24).

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **SQLite** (modo WAL) | Un archivo dentro del proceso: sin servidor que instalar, actualizar ni vigilar; consultas en microsegundos (sin red); copia continua simple del archivo y del registro WAL; en las pruebas, base en memoria; búsqueda de texto incluida (FTS5) | Un solo escritor a la vez; sin réplicas de lectura; no sirve si el negocio pasa a varios servidores |
| PostgreSQL | El más completo; muchos escritores; réplicas | Un servicio más que instalar, actualizar, respaldar y vigilar; pruebas más lentas o con contenedores; capacidad que no se usa |
| MySQL/MariaDB | Conocido | Los mismos costos que PostgreSQL, con menos funciones |
| Base documental (MongoDB) | Esquema flexible | El dominio es relacional (ventas, renglones, stock, pedidos); transacciones e informes más difíciles |

## Decisión
- **SQLite** en modo WAL, en un archivo del disco de la VPS, accedido solo por el proceso del backend.
- Toda operación que toca varias tablas (cobrar: venta + stock + anomalías) va en **una transacción**.
- La copia continua y los respaldos se deciden en el ADR de respaldos (copia del WAL dentro de Oracle).

## Justificación
- **Rendimiento:** con 50 ventas por día, SQLite está ocioso; sin viaje por la red, cada consulta tarda
  microsegundos. Menos procesos = menos memoria en la VPS gratuita.
- **Agentes y KISS:** nada que configurar; las pruebas abren una base en memoria en milisegundos; un
  solo dialecto SQL simple.
- **Resguardo:** la copia continua del archivo cumple la pérdida máxima de 1 minuto.
- **Costo:** cero.

## Lo que se pierde
- Un solo escritor: las escrituras se ponen en fila. Con 2 dispositivos no se nota.
- Sin servidor de base aparte no hay consola remota: se consulta por SSH.
- **Se revisa si:** `devices.concurrent` > 10, `sales.perDay` > 500 de promedio mensual,
  `products.total` > 100.000 o `time.server` p95 > 0,2 s por causa de la base.

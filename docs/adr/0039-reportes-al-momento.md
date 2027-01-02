# ADR-0039 — Reportes: consultas al momento, sin resúmenes guardados

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RF-RE-01, RF-RE-02, RF-RE-04, RF-RE-05, RF-RE-06; RNF-10, RNF-27; ADR-0021,
  ADR-0023, ADR-0028

## Contexto
Reportes (CU-16) muestra ventas por día, semana, mes y año, margen bruto, costos fijos, deudas, más
vendidos, avance del conteo y la comparación con el período anterior. El margen necesita lo que costó cada
producto **cuando se vendió**. Supuestos (RNF-20): `sales.perDay` = 50, `sales.linesPerSale` = 7 (unas
130.000 líneas por año), `time.server` p95 < 0,2 s.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **Consultas al momento** sobre las tablas, con índices por fecha | Un solo lugar por indicador; siempre al día; sin código de mantenimiento | Cada apertura recorre el período (milisegundos a este volumen) |
| Resúmenes por día guardados al cobrar | Consultas constantes | Dos lugares por regla; hay que corregir el resumen en anulaciones |
| Resúmenes recalculados por la noche | Simple de consultar | Temporizador sin necesidad (RNF-28); datos de ayer |
| Base aparte para análisis | Escala mucho | Sobra para este volumen |

## Decisión
1. La pantalla arma `ReportsData` (`src/shared/reports/types.ts`) con dos pedidos a la vez (ADR-0028) y se muestra
   cuando llegaron los dos: `GET /api/reports/now` (el `PeriodReport` del día, la semana y el mes en curso, y
   `BusinessToday`) y `GET /api/reports/year` (el del año, que pesa más que todo lo demás junto). Así el servidor
   atiende a los otros entre uno y otro, y cambiar de período en pantalla no pide nada. `GET /api/reports/reports`
   contesta todo junto para las pantallas abiertas con una versión anterior (ADR-0041 §3). Las consultas Kysely están en
   `src/backend/reports/db/`, una por indicador, y suma la base: una venta por fila detiene al servidor. La comparación
   con el período anterior es la misma consulta con otras fechas, hasta el mismo punto del período. Una prueba
   (`src/backend/app/yearSpeed.test.ts`) cuida cuánto trabajan con dos años de ventas cargados.
2. **Costo al vender:** cada línea de venta guarda el costo unitario del producto en ese momento (entero,
   ADR-0023), con el descuento habitual del proveedor (RF-PR-14); el margen bruto suma esas líneas, nunca el costo actual.
   Una venta escrita después de su día (del cuaderno, sin internet) lleva el de ese momento (`src/backend/app/listAt.ts`): la lista, si
   incluía IVA, la alícuota y el descuento de entonces: el último pedido mandado o el precio de la factura que regía (los reemplazados se guardan
   en `invoice_cost_change`).
   La alícuota de entonces sale de `vatRateAt` ([ADR-0065](0065-alicuota-general-del-iva.md)), también la de lo recibido («Compras»). Con ese mismo costo se mira si se vendió bajo el costo (RF-AN-03).
   **Lo de cada uno** (RF-RE-06) sale de esas mismas dos consultas, agrupadas también por quién cobró: no hay una más.
3. Índices por fecha en ventas, pagos, cobros, compras y costos fijos. Los días se cortan en hora de
   Argentina (ADR-0023).
4. Los gráficos los dibuja el cliente en SVG, como la pantalla aprobada; sin librería.

## Justificación
- **Datos y velocidad:** respuestas chicas, comprimidas; el servidor hace la suma.
- **Agentes y KISS:** cada número sale de una consulta legible; no hay datos duplicados que se
  desincronicen.
- **CPU:** calcular al abrir es despreciable con este volumen.

## Lo que se pierde
- Un año completo recorre unas 130.000 líneas en cada apertura.

## Se revisa si
La ruta de reportes supera `time.server` o `sales.perDay` > 500: se agrega un resumen por día.

# ADR-0039 — Reportes: consultas al momento, sin resúmenes guardados

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RF-RE-01, RF-RE-02, RF-RE-04, RF-RE-05; RNF-10, RNF-27; ADR-0021,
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
1. Un `GET /api/reports/reports` (ADR-0028) arma `ReportsData` (`src/shared/reports/types.ts`): el
   `PeriodReport` de los cuatro períodos en curso (cambiar de período en pantalla no pide nada) y
   `BusinessToday`, con consultas Kysely en `src/backend/reports/db/`, una por indicador. La comparación con
   el período anterior es la misma consulta con otras fechas, hasta el mismo punto del período.
2. **Costo al vender:** cada línea de venta guarda el costo unitario del producto en ese momento (entero,
   ADR-0023), con el descuento habitual del proveedor (RF-PR-14); el margen bruto suma esas líneas, nunca el costo actual.
3. Índices por fecha en ventas, pagos, cobros, compras y costos fijos. Los días se cortan en hora de
   Argentina (ADR-0023).
4. Los gráficos los dibuja el cliente en SVG, como la pantalla aprobada; sin librería.

## Justificación
- **Datos y velocidad:** una sola respuesta por pantalla, comprimida; el servidor hace la suma.
- **Agentes y KISS:** cada número sale de una consulta legible; no hay datos duplicados que se
  desincronicen.
- **CPU:** calcular al abrir es despreciable con este volumen.

## Lo que se pierde
- Un año completo recorre unas 130.000 líneas en cada apertura.

## Se revisa si
La ruta de reportes supera `time.server` o `sales.perDay` > 500: se agrega un resumen por día.

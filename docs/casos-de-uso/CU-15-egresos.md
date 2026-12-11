# CU-15 — Egresos: facturas de proveedores y gastos

**Objetivo:** registrar lo que sale de la caja para calcular la rentabilidad.
**Actores:** cualquier usuario.
**Requisitos:** RF-CO-04, RF-RE-03.
**Dependencias:** CU-02 (blanda: categorías); CU-13 (blanda: la factura puede venir de una recepción).

## Flujos
- **Factura de proveedor:** se registra (o se toma de la recepción) con su vencimiento; se marca pagada.
- **Gasto:** se registra con categoría, fecha y monto. Los gastos recurrentes se generan solos cada
  mes y se confirman con un toque.

## Parámetros
Categorías de gastos.

# CU-15 — Egresos: facturas de proveedores y costos fijos

**Objetivo:** registrar lo que sale de la caja para calcular la rentabilidad.
**Actores:** cualquier usuario.
**Requisitos:** RF-CO-04, RF-RE-03.
**Dependencias:** CU-02 (blanda: categorías); CU-13 (blanda: la factura puede venir de una recepción).

## Flujos
- **Factura de proveedor (costo de la mercadería):** se registra con una foto que se lee y se verifica (o se toma
  de la recepción) con su vencimiento
  y se marca pagada; o se registra ya pagada, con la fecha del pago.
- **Costo fijo (incluidos los impuestos pagados):** se registra con categoría, fecha y monto. Los recurrentes
  se generan solos cada mes y se confirman con un toque.

## Reglas
- La lectura de fotos sigue CU-18 (tope de gasto, fallas, lecturas sin confirmar).

## Parámetros
Categorías de costos fijos.

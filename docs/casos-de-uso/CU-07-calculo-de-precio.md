# CU-07 — Cálculo del precio de venta

**Objetivo:** proponer un precio sugerido correcto y explicado.
**Actores:** — (servicio usado por CU-09 y CU-14).
**Requisitos:** RF-PR-01, RF-PR-02, RF-PR-03, RF-PR-04, RF-PR-07, RF-PR-08, RF-PR-09, RF-PR-11, RF-PR-12, RF-LP-17.
**Dependencias:** CU-04 (dura: precios de lista), CU-02 (blanda: parámetros), CU-12 (blanda: descuento del último pedido; sin pedidos se usa la regla "sin pedido").
**Entrega para otros CU:** cálculo + **explicación de la fórmula** como componente visible.

## Cálculo
1. Determina la **base** según RF-PR-08 (con pedido / sin pedido / provisorio) e informa su origen.
2. Aplica IVA si la base no lo incluye, el % de ganancia elegido y el recargo del medio de pago.
3. Redondea hacia arriba al múltiplo configurado, por unidad o por total de línea.
4. Devuelve el precio sugerido y la fórmula con todos sus valores, más el precio sugerido del proveedor si existe.

## Reglas
- % de ganancia: opciones configurables (300, 200, 100, 50, 25); se recuerda el último elegido por
  producto; sin preselección si nunca se vendió.
- Sin pedido: ofrece el descuento del último pedido a ese proveedor como sugerencia de un toque.

## Parámetros
Múltiplo de redondeo · opciones de % · recargos y descuentos por medio de pago.

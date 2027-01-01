# CU-07 — Cálculo del precio de venta

**Objetivo:** proponer un precio sugerido correcto y explicado.
**Actores:** — (servicio usado por CU-09 y CU-14).
**Requisitos:** RF-PR-01, RF-PR-02, RF-PR-03, RF-PR-04, RF-PR-06, RF-PR-07, RF-PR-08, RF-PR-09, RF-PR-11, RF-PR-12, RF-LP-17.
**Dependencias:** CU-04 (dura: precios de lista), CU-02 (blanda: parámetros), CU-12 (blanda: descuento del último pedido; sin pedidos se usa la regla "sin pedido").
**Entrega para otros CU:** cálculo + **explicación de la fórmula** como componente visible.

## Cálculo
1. Determina la **base** según RF-PR-08 (con pedido / sin pedido / provisorio) e informa su origen.
2. Aplica el % de ganancia elegido y, al final, el IVA si la base no lo incluye: da el precio por unidad, sin redondear.
3. Devuelve el precio sugerido y la fórmula con todos sus valores, más el precio sugerido del proveedor si existe.
4. En la venta, suma los renglones, aplica el recargo del medio de pago y **redondea hacia arriba el total**
   al múltiplo configurado (RF-PR-06). Es el único redondeo.

## Reglas
- % de ganancia: opciones configurables (300, 200, 100, 50, 25) u otro número entero de 0 a 1000, escrito; se recuerda el último elegido por
  producto; sin preselección si nunca se vendió.
- Sin pedido: ofrece el descuento del último pedido a ese proveedor como sugerencia de un toque.

- Con varios descuentos en el último pedido, la base usa el real (RF-CO-05). Corregirlos en un pedido enviado cambia el precio
  sugerido de sus productos, salvo que después, o el mismo día, se haya elegido «Usar el precio de la factura» (RF-AN-02).

## Parámetros
Múltiplo de redondeo · opciones de % · recargos y descuentos por medio de pago.

# CU-12 — Pedidos a proveedores

**Objetivo:** saber qué se pidió, a qué precio y descuento, y cuándo llega.
**Actores:** vendedor.
**Requisitos:** RF-CO-01, RF-CO-05, RF-CO-06, RF-LP-15, RF-LP-16.
**Dependencias:** CU-06 (dura, contexto compra), CU-04 (dura).

## Flujo principal
1. Desde la búsqueda en el catálogo (con ofertas visibles) el usuario agrega productos al pedido en
   borrador de su proveedor. Se sugieren los productos bajo su stock mínimo.
2. Indica cantidades; el % de descuento viene precargado con el último usado con ese proveedor y se
   puede cambiar para todo el pedido o para un renglón.
3. Indica la fecha esperada de llegada y marca el pedido como enviado (registro interno).

## Estados
borrador → enviado → recibido parcial → recibido → cancelado.

## Anomalías que genera
Pedido atrasado.

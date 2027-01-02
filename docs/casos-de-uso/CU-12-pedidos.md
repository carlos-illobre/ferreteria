# CU-12 — Pedidos a proveedores

**Objetivo:** saber qué se pidió, a qué precio y descuento, y cuándo llega.
**Actores:** vendedor.
**Requisitos:** RF-CO-01, RF-CO-05, RF-CO-06, RF-LP-15, RF-LP-16.
**Dependencias:** CU-06 (dura, contexto compra), CU-04 (dura).

## Flujo principal
1. Desde la búsqueda en el catálogo (con ofertas visibles) el usuario agrega productos al pedido en
   borrador de su proveedor. Se sugieren los productos bajo su stock mínimo.
   Se pide en lo que vende el proveedor, aunque se venda por kilo (RF-VE-18).
2. Indica cantidades; los descuentos vienen precargados con los del último pedido a ese proveedor, para revisar. Los escribe
   juntos («10+5+3») para todo el pedido o para un renglón, y ve la cuenta paso a paso (RF-CO-05).
3. Indica la fecha esperada de llegada y marca el pedido como enviado (registro interno).

«Total sin IVA» y «con IVA» usan la alícuota de cada producto (RF-PR-16): la de hoy en un borrador, la que tenía al enviarlo
en los demás. De una lista que incluye el IVA, los totales lo descuentan antes («Lista, sin su IVA»).

## Flujo alternativo
- **Corregir los descuentos** de un pedido enviado o recibido: «Corregir» (en el celular, tocando el descuento). Se recalcula su
  total con los precios de lista con que se envió, cambia el precio sugerido de sus productos y queda en Actividad. Con
  «Deshacer».

## Estados
borrador → enviado → recibido parcial → recibido → cancelado.

## Anomalías que genera
Pedido atrasado.

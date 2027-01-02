# CU-13 — Recepción de mercadería

**Objetivo:** ingresar la mercadería con una foto, sin tipear.
**Actores:** vendedor.
**Requisitos:** RF-CO-02, RF-CO-03, RF-CO-07, RF-CO-08, RF-CO-09, RF-CO-10.
**Dependencias:** CU-12, CU-08, CU-03 (duras).

## Flujo principal
1. El vendedor saca una foto del remito o la factura, con la cámara de la laptop o con el celular (RF-GE-19).
2. El sistema lee proveedor, número, fecha y renglones, y los vincula con los productos del catálogo
   y con el pedido abierto del proveedor. Cada renglón se ve apenas está leído (RF-CO-02).
3. El vendedor verifica la lectura, corrige lo que no coincida con el remito y confirma.
4. Se suma el stock (CU-08), cada unidad por lo que trae («2 × 25 kg = 50 kg al stock», RF-VE-18), y el pedido pasa a recibido o recibido parcial.

## Flujos alternativos
- **Lectura cortada:** lo leído queda, pero no se confirma sin reintentar o elegir «Dejar lo leído» (RF-CO-02).
- **Sin pedido:** la recepción se registra igual.
- **Renglón con parecidos:** se elige el producto con un toque, o se revisa el que vino elegido (RF-CO-10).
- **Renglón sin producto en ninguna lista:** se crea un producto provisorio con los datos leídos;
  se vincula solo cuando llega una lista que lo contiene.

## Anomalías que genera
Diferencia pedido/recepción · producto provisorio · precio facturado distinto del pedido · lectura corregida por el empleado.

## Reglas
- Lectura de costo mínimo (ADR-0034). Tope de gasto, fallas y lecturas sin confirmar: CU-18.
- Los precios del remito o la factura son sin IVA; el del pedido se compara también sin IVA, aunque la lista del
  proveedor lo incluya (RF-LP-06). Coincide también si es el de antes de los descuentos del pedido (RF-CO-09).
- Con un precio distinto, al terminar ofrece corregir el descuento en el pedido (RF-CO-05).
- El producto provisorio llega a Anomalías con un sugerido: el producto de la lista del mismo proveedor que más
  palabras comparte con él, y el parecido en % (CU-03).

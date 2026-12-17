# AN — Anomalías

- **RF-AN-01** `[SI]` Pantalla de anomalías donde se listan los eventos extraños. Una anomalía
  nunca bloquea la operación que la origina.
- **RF-AN-02** `[SI]` Una anomalía se marca como **revisada** con un comentario.
  `[OK]` Según su tipo, la anomalía ofrece además **resolver el caso con un toque**, y resolverlo la
  marca como revisada:
  - precio facturado distinto: usar el precio de la factura o dejar el del pedido;
  - planilla sin parser: pedir el parser nuevo (RF-LP-02; después muestra «Pedido» con la fecha) o
    descartar la planilla;
  - diferencia de conteo: aceptar lo contado o volver a contar;
  - producto provisorio: vincularlo con el producto sugerido o elegir otro.
- **RF-AN-03** Anomalías del MVP (cada umbral se configura en Administración):
  | Anomalía | Origen |
  |---|---|
  | Movimiento (venta, baja) que deja en negativo el stock de un producto inventariado | RF-IN-02 |
  | Planilla sin parser que la reconozca (se cierra sola al importarse) | RF-LP-02, RF-LP-04 |
  | Planilla que reconocen dos parsers (no se importa; se marca revisada con comentario) | RF-LP-02 |
  | Cambio en la respuesta del selector de IVA de un formato | RF-LP-06 |
  | Precio manual que difiere del sugerido más que el umbral | RF-PR-10 |
  | Venta por debajo del costo | RF-AN-03 |
  | Precio que cambió mientras se cobraba (se cobró el que se mostró) | RF-PR-13 |
  | Diferencia en un conteo de producto inventariado | RF-IN-05 |
  | Diferencia entre pedido y recepción | RF-CO-07 |
  | Producto provisorio (renglón de remito que no está en ninguna lista) | RF-CO-08 |
  | Precio facturado distinto del pedido | RF-CO-09 |
  | Aumento de costo de un proveedor mayor al umbral | RF-AN-03 |
  | Anulación o devolución de venta | RF-VE-08 |
  | Diferencia en el cierre de caja | RF-VE-09 |
  | Venta diferida (informativa) | RF-VE-05 |
  | Lectura de foto corregida por el empleado | RF-AN-03 |
  | Lista con muchas filas que no se pudieron leer | RF-AN-03 |
  | Pedido atrasado | RF-CO-06 |

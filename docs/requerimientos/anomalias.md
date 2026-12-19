# AN — Anomalías

- **RF-AN-01** `[SI]` Pantalla de anomalías donde se listan los eventos extraños. Una anomalía
  nunca bloquea la operación que la origina.
- **RF-AN-02** `[SI]` Una anomalía se marca como **revisada** con un comentario.
  `[OK]` Según su tipo, la anomalía ofrece además **resolver el caso con un toque**, y resolverlo la
  marca como revisada:
  - precio facturado distinto: «Usar el precio de la factura» lo guarda como costo del producto: es la base
    del precio de venta y del margen de las ventas siguientes (RF-PR-08) hasta que cambie su precio de lista o
    se envíe otro pedido con él. «Dejar el del pedido» no cambia nada;
  - planilla sin parser: pedir el parser nuevo (RF-LP-02; después muestra «Pedido» con la fecha) o
    descartar la planilla;
  - diferencia de conteo: «Quedarse con lo contado» deja el stock contado. «Volver a contar» pone el producto
    primero entre las sugerencias de Inventario (RF-IN-13) hasta que se lo vuelva a contar;
  - producto provisorio: «Vincular con el sugerido», o «Elegir otro», que abre el mismo buscador de productos
    de Vender y Pedidos para elegir el producto de la lista. Al vincularlo, el producto elegido recibe el stock
    del provisorio (RF-CO-08).
  Los botones que solo llevan a la operación («Ver el pedido», «Ver la venta») andan sin comentario; solo
  «Marcar revisada» lo pide.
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
  | Ya están las fotos para la prueba de IA (se cierra sola al elegir el proveedor) | RF-GE-10 |
  | Lista con muchas filas que no se pudieron leer | RF-AN-03 |
  | Pedido atrasado | RF-CO-06 |

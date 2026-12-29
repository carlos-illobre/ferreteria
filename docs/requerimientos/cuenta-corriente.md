# CC — Cuenta corriente

- **RF-CC-01** `[SI]` Alta de clientes autorizados a comprar en cuenta corriente (solo quienes
  demostraron compromiso de pago). `[OK]` También se cargan clientes **sin** cuenta corriente (por
  ejemplo, una empresa que paga en el momento y pide Factura A): cada cliente tiene la marca «puede
  llevar a cuenta», y solo con ella se le vende en cuenta corriente.
  `[SI]` Datos: **nombre** (se usa para buscar) y una descripción en texto libre.
  `[SI]` Su factura: **B** (consumidor final, por defecto) o **A** (responsable inscripto), y en ese
  caso su **CUIT**. Sus ventas toman esa factura sola (RF-VE-03).
- **RF-CC-02** `[SI]` Buscar un cliente y ver su deuda, fechas y productos comprados.
- **RF-CC-03** `[SI]` Registrar el pago y cancelar la deuda.
  `[OK]` Nunca se cobra más de lo que debe hoy. Si la deuda bajó desde que se abrió la pantalla (otro pago, una compra
  anulada, otro precio), no se cobra nada: queda lo escrito, muestra la deuda nueva y pide corregir.
- **RF-CC-04** `[SI]` La deuda se cobra a **precio actual**: se guarda como productos y cantidades
  y su monto se recalcula al precio de venta vigente, con el % de ganancia de la venta.
  `[SI]` Si al vender se aceptó el descuento del proveedor (RF-PR-08), el cliente lo conserva, aunque después haya un
  pedido con otro. Sin aceptarlo, vale el del último pedido del producto, como en Vender.
  `[OK]` Si la venta fue con precio manual, al precio original se le aplica la variación del costo
  desde la fecha de venta, con el mismo descuento del proveedor en los dos costos: el que tenía
  la venta. Un pedido o un precio de factura posteriores no la cambian; una lista nueva, sí. El **cálculo se muestra explícito** a quien cobra.
- **RF-CC-05** `[SI]` Pagos parciales, imputados de la deuda más vieja a la más nueva.
  `[OK]` Cada pago dice qué compras canceló y, si después se devolvió plata de él, cuánto y qué día (RF-VE-08).
- **RF-CC-06** `[SI]` Bloquear un cliente para nuevas ventas en cuenta corriente, conservando su historial.
- **RF-CC-07** `[OK]` La lista de clientes se filtra por **los que deben** y **los bloqueados**.

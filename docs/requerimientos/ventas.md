# VE — Ventas

- **RF-VE-01** `[SI]` Buscar productos por texto o por código de barras, escaneado con la cámara
  del celular o de la laptop. Se encuentran aunque su stock sea 0 o desconocido. `[OK]` Cada
  resultado muestra nombre, marca, presentación, proveedor, precio sugerido, stock (o "sin contar")
  y si está discontinuado.
- **RF-VE-02** `[SI]` Vender un producto sin stock está permitido: la venta se registra y descuenta stock.
- **RF-VE-03** `[SI]` Toda venta lleva factura: se registra si es **Factura A** (empresa con CUIT,
  responsable inscripto) o **Factura B** (consumidor final), como dato informativo. No hay venta sin
  factura. El sistema **no emite** facturas.
  `[SI]` El tipo se elige solo: **A** si la venta es a un cliente cargado como responsable inscripto
  con CUIT (RF-CC-01); si no, **B**. El vendedor puede cambiarlo en esa venta.
  `[OK]` En **cualquier** venta se puede indicar, opcionalmente, un cliente cargado; sin cliente, la
  venta es de «Cliente de mostrador».
- **RF-VE-04** `[SI]` Medios de pago: efectivo, Mercado Pago, transferencia, tarjeta de débito,
  tarjeta de crédito y cuenta corriente. **Un medio por venta.** Solo se registra el medio (sin
  integración). Nunca se guardan datos de tarjetas. En cuenta corriente se elige el cliente.
- **RF-VE-05** `[SI]` Si se corta internet se vende en papel; después se cargan esas **ventas
  diferidas** con su fecha real. `[OK]` Se le saca una **foto a la hoja del cuaderno** y se leen
  sus ventas (productos, cantidades, precios y medio de pago); el vendedor revisa lo leído, corrige
  lo que haga falta y las guarda. También se pueden cargar a mano. *Excepción a la carga manual,
  justificada por la falta de modo offline.* Con la
  ampliación [sin internet](sin-internet.md), el papel queda para lo que ella no cubre.
  `[OK]` Hasta 7 días atrás (configurable); quedan marcadas en Ventas del día y en la auditoría; se
  respeta el precio anotado en papel.
- **RF-VE-06** `[OK]` Solo se venden productos de alguna lista de proveedor o productos provisorios (RF-CO-08).
- **RF-VE-07** `[SI]` Cantidades con decimales para productos fraccionables, siempre en valores
  "redondos" (100 g sí, 78 g no). `[OK]` Cada producto fraccionable tiene un **paso de venta**
  (ej. 100 g, 0,5 m); el paso por defecto de cada unidad se configura en Administración.
- **RF-VE-08** `[SI]` Anular una venta o registrar una devolución, con motivo; el producto vuelve
  al stock; queda en la auditoría.
- **RF-VE-09** `[OK]` Cierre de caja diario por medio de pago; las diferencias generan una anomalía.
- **RF-VE-10** `[SI]` Si se escanea un código de barras desconocido, el vendedor busca el producto por
  texto y el sistema **asocia ese código** al producto para siempre. Así se van cargando los códigos
  a medida que se vende o se cuenta (la mayoría de las listas no los trae). *Carga manual mínima,
  una sola vez por producto.*
- **RF-VE-12** `[OK]` Ventas del día: se filtran por medio de pago (efectivo, digitales, a cuenta) y
  se ven las anuladas. También se pueden ver las ventas y la caja de **otro día**, eligiendo la fecha.
- **RF-VE-13** `[OK]` **Apertura de caja:** se registra la hora y el fondo de cambio con el que
  empieza el día; el cierre (RF-VE-09) lo tiene en cuenta.

# CO — Compras, recepción y proveedores

- **RF-CO-01** `[SI]` Registrar pedidos a proveedores con la fecha esperada de llegada. Es un
  registro **interno** (el sistema no se comunica con el proveedor): sirve para saber qué llega y
  cuándo, y para fijar la base del precio de venta (RF-PR-08).
- **RF-CO-02** `[SI]` Registrar la llegada de mercadería con una **foto** del remito o la factura:
  el sistema lee los datos y el empleado verifica la lectura antes de sumar stock.
- **RF-CO-03** `[OK]` La lectura de fotos debe tener un **costo mínimo**. La tecnología se decide en
  el diseño arquitectónico.
- **RF-CO-04** `[OK]` Facturas de proveedores con vencimiento, que se marcan como pagadas; sin conciliación bancaria.
  La factura se registra con una **foto**: el sistema lee proveedor, número, total y vencimiento, y el usuario
  verifica la lectura (como en RF-CO-02). También se registra una factura que ya está pagada, con la fecha del
  pago. Son el costo de la mercadería.
- **RF-CO-05** `[OK]` Descuento del proveedor en el pedido: un único % por pedido, **precargado con
  el último descuento** usado con ese proveedor, editable y modificable en un renglón puntual; sin
  descuentos sucesivos en el MVP. *Excepción a la carga manual:* el descuento se negocia en cada compra.
- **RF-CO-06** `[OK]` Estados del pedido: borrador → enviado → recibido parcial → recibido →
  cancelado; aviso de pedidos atrasados.
- **RF-CO-07** `[OK]` La recepción se vincula al pedido abierto del proveedor o se registra sin
  pedido; las diferencias entre pedido y recepción generan anomalía.
- **RF-CO-08** `[OK]` Un renglón de remito o factura cuyo producto no está en ninguna lista se
  registra como **producto provisorio** con los datos leídos de la foto (sin carga manual), suma
  stock y genera una anomalía. Cuando se importa una lista que lo contiene, se vincula a ese producto.
- **RF-CO-09** `[OK]` Si la factura recibida trae precios distintos de los del pedido, se genera una anomalía.

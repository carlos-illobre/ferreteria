# CO — Compras, recepción y proveedores

- **RF-CO-01** `[SI]` Registrar pedidos a proveedores con la fecha esperada de llegada. Es un
  registro **interno** (el sistema no se comunica con el proveedor): sirve para saber qué llega y
  cuándo, y para fijar la base del precio de venta (RF-PR-08).
- **RF-CO-02** `[SI]` Registrar la llegada de mercadería con una **foto** del remito o la factura:
  el sistema lee los datos y el empleado verifica la lectura antes de sumar stock.
- **RF-CO-03** `[OK]` La lectura de fotos debe tener un **costo mínimo** (ADR-0034).
- **RF-CO-04** `[OK]` Facturas de proveedores con vencimiento, que se marcan como pagadas; sin conciliación bancaria.
  La factura se registra con una **foto**: el sistema lee proveedor, número, total y vencimiento, y el usuario
  verifica la lectura (como en RF-CO-02). También se registra una factura que ya está pagada, con la fecha del
  pago. Son el costo de la mercadería.
- **RF-CO-05** `[SI]` Descuentos del proveedor en el pedido: los que sean, **uno sobre otro** (10 %, después 5 % de lo que
  queda…), escritos juntos en una caja («10+5+3»), con la cuenta paso a paso y el **descuento real** (17,07 %). *Excepción a la
  carga manual:* cuántos son y de cuánto se sabe recién en cada compra.
  - **Se pueden corregir** con el pedido ya enviado o recibido: cambia el precio sugerido de ahí en más; las ventas hechas, nunca.
  - **Los propios de un producto reemplazan** a los del pedido. Su caja empieza con los del pedido, para sumarle («+5»), y no
    sigue lo que cambie después en el pedido. Vacía, vuelve a los del pedido.
  - **Un pedido nuevo empieza con los del último** enviado a ese proveedor y pide revisarlos.
  - **Sin recargos** (+3 %) **ni descuentos en plata.** El IVA no va en la caja: se suma al final.
  - `[OK]` Hasta 10, cada uno mayor que 0 y menor que 100, con dos decimales. Lo que no se entiende no se guarda: dice por qué, y el
    pedido no se envía así.
- **RF-CO-06** `[OK]` Estados del pedido: borrador → enviado → recibido parcial → recibido →
  cancelado; aviso de pedidos atrasados.
- **RF-CO-07** `[OK]` La recepción se vincula al pedido abierto del proveedor o se registra sin
  pedido; las diferencias entre pedido y recepción generan anomalía.
- **RF-CO-08** `[OK]` Un renglón de remito o factura cuyo producto no está en ninguna lista se
  registra como **producto provisorio** con los datos leídos de la foto (sin carga manual), suma
  stock y genera una anomalía. Cuando se importa una lista que lo contiene, se vincula a ese producto.
- **RF-CO-09** `[OK]` Si la factura recibida trae precios distintos de los del pedido, se genera una anomalía. Se comparan al
  centavo, con los descuentos exactos. Si trae el precio **de antes de los descuentos** (los resta al pie), no es una
  diferencia: usar ese precio perdería los descuentos.

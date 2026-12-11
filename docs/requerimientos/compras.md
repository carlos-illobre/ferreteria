# CO — Compras, recepción y proveedores

- **RF-CO-01** `[SI]` Registrar pedidos a proveedores (registro interno, sin comunicación con el
  proveedor) con la fecha esperada de llegada.
- **RF-CO-02** `[SI]` Registrar la llegada de mercadería con una **foto** del remito o la factura:
  el sistema lee los datos y el empleado verifica la lectura antes de sumar stock.
- **RF-CO-03** `[OK]` La lectura de fotos debe tener un **costo mínimo** (ej. un modelo de IA de bajo
  costo). La tecnología se decide en el diseño arquitectónico.
- **RF-CO-04** `[SI]` Registrar facturas de proveedores y sus pagos. Alcance → Q-43.
- **RF-CO-05** `[OK]` Descuento del proveedor:
  - la orden de compra tiene un campo de % de descuento, **precargado con el último descuento**
    usado con ese proveedor y editable (*excepción a la carga manual:* el descuento se negocia en
    cada compra);
  - ese último descuento se aplica al costo de los productos del proveedor que nunca se compraron;
  - si la factura recibida trae otro descuento, **manda la factura**.
  - un único % por orden, que se puede cambiar en un renglón puntual; sin descuentos sucesivos
    (ej. 10% + 5%) en el MVP.

Pendientes: → Q-38 a Q-44.

# PR — Precio de venta

- **RF-PR-01** `[SI]` Fórmula. El redondeo es siempre el **último paso**:
  `precio = redondearArriba( base × (1 + IVA si la base no lo incluye) × (1 + % ganancia), múltiplo )`.
- **RF-PR-02** `[SI]` El vendedor elige el % de ganancia entre opciones configurables
  (iniciales: **300, 200, 100, 50, 25**; siempre números redondos). La elección se guarda por
  producto y se preselecciona en la próxima venta de ese producto.
- **RF-PR-03** `[OK]` Si el producto nunca se vendió, no se preselecciona ningún %.
- **RF-PR-04** `[SI]` La fórmula completa, con sus valores y el **origen de la base**, está siempre
  a la vista del vendedor. El precio calculado es un **precio sugerido**.
- **RF-PR-05** `[SI]` El vendedor puede ingresar el precio a mano. Se guarda y se muestra como
  precio de referencia en las ventas siguientes del producto. Disponibilidad permanente o temporal → Q-72.
- **RF-PR-06** `[SI]` Redondeo **por unidad** por defecto; en la venta, un selector permite
  redondear **el total** de la línea en su lugar.
- **RF-PR-07** `[SI]` El múltiplo de redondeo se configura en Administración (inicial: $1000).
- **RF-PR-08** `[EN REVISIÓN]` **Base del cálculo** (→ Q-70, Q-71):
  - producto con pedido registrado: el precio del **pedido**, con su descuento aplicado (RF-CO-05);
  - producto sin pedido (todo, al principio): el **precio de lista vigente**; en la venta, el
    vendedor puede aplicarle a mano un descuento del proveedor no registrado.
- **RF-PR-09** `[SI]` Si la lista trae un **precio sugerido** por el proveedor, se muestra como
  referencia en la venta, sin usarlo en el cálculo.
- **RF-PR-10** `[OK]` Cuando se ingresa un precio a mano se registra quién lo hizo; si difiere del
  sugerido más que un % configurable, se genera una anomalía.
- **RF-PR-11** `[OK]` Recargo o descuento por medio de pago, configurable (ej. crédito +10%), sin cuotas.

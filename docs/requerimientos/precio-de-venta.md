# PR — Precio de venta

- **RF-PR-01** `[SI?]` Fórmula. El redondeo es siempre el **último paso**:
  `precio = redondearArriba( lista × (1 − descuento) × (1 + IVA si la lista no lo incluye) × (1 + % ganancia), múltiplo )`.
  Origen del descuento → Q-03.
- **RF-PR-02** `[SI?]` El vendedor elige el % de ganancia entre opciones configurables
  (iniciales: **300, 200, 100, 50, 25**; siempre números redondos). La elección se guarda por
  producto y se preselecciona en la próxima venta de ese producto.
- **RF-PR-03** `[OK]` Si el producto nunca se vendió, no se preselecciona ningún %.
- **RF-PR-04** `[ORIG]` La fórmula completa, con sus valores, está siempre a la vista del vendedor.
- **RF-PR-05** `[ORIG]` El vendedor puede ingresar el precio a mano. Se guarda y se muestra como
  precio de referencia en las ventas siguientes del producto.
  *Excepción a la carga manual, temporal:* se elimina cuando el vendedor valide la fórmula.
- **RF-PR-06** `[SI?]` Redondeo **por unidad** por defecto; en la venta, un selector permite
  redondear **el total** de la línea en su lugar.
- **RF-PR-07** `[ORIG]` El múltiplo de redondeo se configura en Administración (inicial: $1000).

Pendientes: → Q-18 a Q-20.

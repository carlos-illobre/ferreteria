# PR — Precio de venta

- **RF-PR-01** `[SI]` Fórmula del precio por unidad, **sin redondear**:
  `precio = base × (1 + % ganancia) × (1 + IVA si la base no lo incluye)`. Si el producto se vende por metro, kilo o litro, la base es
  la de la lista dividida por lo que trae (RF-VE-18), y la fórmula lo dice: «÷ 25 kg».
  Se muestra en ese orden: precio de lista, menos descuentos, más ganancia y, al final, más IVA.
  El IVA es el de cada producto (RF-PR-16); si la lista ya lo incluye, no se suma y se dice (RF-PR-15).
  El redondeo es siempre el **último paso**, sobre el total de la venta (RF-PR-06).
- **RF-PR-02** `[SI]` El vendedor elige el % de ganancia entre opciones configurables
  (iniciales: **300, 200, 100, 50, 25**) o escribe otro en «Otro»: cualquier número entero de **0 a 1000**. Con otra cosa
  dice por qué y no lo aplica. La elección se guarda por producto y se preselecciona en la próxima venta de ese producto.
- **RF-PR-03** `[OK]` Si el producto nunca se vendió, no se preselecciona ningún %.
- **RF-PR-04** `[SI]` La fórmula completa, con sus valores y el **origen de la base**, está siempre
  a la vista del vendedor. El precio calculado es un **precio sugerido**.
- **RF-PR-05** `[SI]` El vendedor puede ingresar el precio a mano. Se guarda y se muestra como
  precio de referencia en las ventas siguientes del producto. Está **siempre disponible**: es el
  medio para corregir errores (*excepción permanente a la carga manual*). Al abrirlo, el precio que hay queda seleccionado: lo que
  se escribe lo reemplaza. «Quitar» vuelve al precio calculado.
- **RF-PR-06** `[SI]` El redondeo se hace **siempre al final, sobre el total de la venta**:
  `total = redondearArriba( Σ (precio por unidad × cantidad) × (1 + recargo del medio de pago), múltiplo )`.
  No hay redondeo por unidad ni por renglón, ni un selector para elegirlo. El total se calcula con
  los precios por unidad exactos; en pantalla, cada precio por unidad se muestra al peso, sin centavos.
- **RF-PR-07** `[SI]` El múltiplo de redondeo se configura en Administración (inicial: $1000).
- **RF-PR-08** `[OK]` **Base del cálculo:**
  - producto con pedido registrado: **precio de lista vigente × (1 − descuento del último pedido**
    de ese producto) (RF-CO-05), para seguir la inflación sin perder el descuento negociado. Con varios, uno sobre otro, es el
    descuento real con dos decimales, y la fórmula los dice: «− 17,07 % del último pedido (10+5+3)»;
  - producto sin pedido (todo, al principio): el **precio de lista vigente**; en la venta se ofrece
    el descuento del último pedido a ese proveedor como **sugerencia de un toque**: se acepta o se quita, no se
    escribe otro;
  - producto provisorio (RF-CO-08): el precio leído del remito o la factura; si no lo hay, precio manual.
- **RF-PR-09** `[SI]` Si la lista trae un **precio sugerido** por el proveedor, se muestra como
  referencia en la venta, sin usarlo en el cálculo.
- **RF-PR-10** `[OK]` Cuando se ingresa un precio a mano se registra quién lo hizo; si difiere del
  sugerido más que un % configurable, se genera una anomalía.
- **RF-PR-11** `[OK]` Recargo o descuento por medio de pago, configurable (ej. crédito +10%), sin cuotas. De
  fábrica, 0 % en todos.
- **RF-PR-12** `[SI]` Un botón con forma de ojo, siempre a mano y en todas las pantallas, oculta con
  asteriscos lo interno (precios de lista, costos, IVA, porcentajes de ganancia, la fórmula, la caja y los
  reportes), como en las aplicaciones de los bancos, para que un cliente cerca de la pantalla no lo vea. El
  **precio de venta** sigue a la vista: el de cada producto y todos los importes de la venta en curso (precio
  y importe de cada renglón, total y lo que se cobra con cada medio de pago, con su recargo). La elección se
  recuerda.
- **RF-PR-13** `[OK]` Si al cobrar el servidor tiene un precio distinto del que mostró el dispositivo,
  la venta no se cobra: los renglones que cambiaron muestran el precio anterior tachado y el nuevo, con
  el total nuevo, y el vendedor vuelve a tocar Cobrar. Los renglones con precio a mano no cambian.
  Si el precio cambia en los segundos que el cobro espera para poder deshacerlo (RNF-08), se cobra al precio
  que se mostró y se genera una anomalía.
- **RF-PR-14** `[OK]` **El descuento del proveedor de un renglón se compara con el habitual:** el del último pedido
  de ese producto o, si no tiene, el del último pedido a su proveedor (RF-PR-08). Si el costo que resulta difiere del
  que da el habitual más que el % de RF-PR-10, se genera una anomalía; la venta se registra igual. Vale para el cobro
  y para la venta que llega después (RF-SC-15). El costo que se guarda con la venta es siempre el del descuento habitual:
  de él salen la ganancia estimada (RF-RE-02) y lo que debe un cliente (RF-CC-04).
- **RF-PR-15** **El IVA se ve:**
  - `[SI]` En Vender, sin abrir nada: el costo de cada renglón dice «con IVA» y «Cómo sale el total» dice, debajo de «Suma de
    los productos», cuánto de esa suma es IVA («IVA 21 % incluido: $ 111.552»).
  - `[OK]` Con productos de distinta alícuota, un renglón por cada una. Es parte de la suma, no un paso más: no se vuelve a
    sumar. Se cuenta sobre los productos, antes del recargo y del redondeo.
  - `[OK]` Un precio a mano es final, con el IVA incluido, y así lo dice su ventana.
  - `[OK]` Donde se ve la fórmula, las mismas palabras: «+ IVA 21 %» o, si la lista lo trae, «IVA ya incluido en la lista (21 %)», que
    suma $ 0.
  - `[OK]` Son números internos: el ojo los tapa (RF-PR-12).
- **RF-PR-16** **La alícuota del IVA:**
  - `[SI]` Se cambia en Administración → Parámetros → Precios, «IVA». De fábrica, **21 %**: la general vigente, la de los
    productos de ferretería (Ley de IVA 23.349, art. 28).
  - `[OK]` De 0 a 100, con hasta dos decimales (10,5).
  - `[OK]` Vale para los productos cuya lista no dice su alícuota y para los provisorios. La que dice la lista gana: algunos
    productos llevan otra (RF-LP-05).
  - `[OK]` Al guardarla cambian en el acto los precios que dependen de ella, también en los dispositivos abiertos. No cambia lo
    ya vendido, recibido ni pedido; una venta que se escribe después de su día lleva la que regía entonces
    ([ADR-0065](../adr/0065-alicuota-general-del-iva.md)). Lo que debe un cliente es a precio de hoy (RF-CC-04), así que sí la sigue.
- **RF-PR-17** `[SI]` En Vender, el costo y el precio van en **colores distintos**, los dos bien legibles, y cada importe dice cuál
  es: **«Precio por unidad»** y **«Precio total»** (por unidad × cantidad). `[OK]` En el celular, sin títulos de columna: «c/u» y «total».

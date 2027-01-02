# CO — Compras, recepción y proveedores

- **RF-CO-01** `[SI]` Registrar pedidos a proveedores con la fecha esperada de llegada. Es un
  registro **interno** (el sistema no se comunica con el proveedor): sirve para saber qué llega y
  cuándo, y para fijar la base del precio de venta (RF-PR-08).
- **RF-CO-02** `[SI]` Registrar la llegada de mercadería con una **foto** del remito o la factura:
  el sistema lee los datos y el empleado verifica la lectura antes de sumar stock.
  `[OK]` **El remito se ve mientras se lee,** como el cuaderno (RF-VE-05): «Subiendo la foto», «Mirando el remito…» y cada renglón apenas
  está leído, con su producto y «Leyendo… 12 renglones». Nada de lo que ya está se corre de lugar; los renglones no se cambian ni se
  confirma nada hasta «Se leyeron 12 renglones · revisalos». «Dejar de leer» no espera más. Si se corta, o se deja de leer:
  - Lo leído queda, con «Se cortó: pueden faltar renglones», y **no se puede sumar al stock** hasta elegir «Reintentar» o «Dejar lo leído».
    Con «Dejar lo leído» la pantalla sigue diciendo que el remito está cortado y deja sumar a mano lo que falta. Los pedidos que no
    llegaron aparecen solo con el remito entero.
  - **«Reintentar», u otra foto del mismo remito,** lo completa: la cantidad corregida queda como la dejó la persona, igual que el proveedor
    y el número puestos a mano; ante la duda quedan los dos renglones y el nuevo dice «Puede estar repetido» (en 0 no suma nada). Mientras se
    saca la otra foto, «Volver a lo leído» vuelve.
  - Se recibe **un remito por vez:** si la otra foto es de otro, queda solo ese y la pantalla dice cuántos renglones del anterior salieron.
- **RF-CO-03** `[OK]` La lectura de fotos debe tener un **costo mínimo** (ADR-0034).
- **RF-CO-04** `[OK]` Facturas de proveedores con vencimiento, que se marcan como pagadas; sin conciliación bancaria.
  La factura se registra con una **foto**: el sistema lee proveedor, número, total y vencimiento, y el usuario
  verifica la lectura (como en RF-CO-02). También se registra una factura que ya está pagada, con la fecha del
  pago. Son el costo de la mercadería.
  `[OK]` Mientras se lee, la foto queda a la vista con «Subiendo la foto», «Mirando la factura…» y «Leyendo…». «Dejar de leer» abre el formulario
  para cargarla a mano, con «Reintentar» arriba: si se lee, completa lo que falta y **nunca pisa lo escrito**.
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
- **RF-CO-10** `[OK]` **El producto de cada renglón del remito.** Seguro, sin nada que revisar: por el código del proveedor, por el código de
  barras o por el nombre entero. Si no, sin IA y solo entre los productos de ese proveedor, por parecido, con las reglas del cuaderno
  (RF-VE-16: las medidas son estrictas, un discontinuado nunca se elige solo):
  - **Uno claro** viene elegido y marcado «Para revisar»: «Está bien» lo confirma y «No es ese» lo saca. Entre varios que tienen todo lo leído,
    es el que está en el pedido abierto. Lo que dice de más el remito no impide reconocerlo.
  - **Varios parecidos:** se muestran hasta cinco para elegir con un toque, con marca y código; «Cambiar» vuelve a mostrarlos. Si no se elige
    ninguno, se crea el provisorio (RF-CO-08).
  - Elegir, confirmar o cambiar el producto no cuenta como corregir la lectura. Lo elegido no se recuerda para la próxima vez.

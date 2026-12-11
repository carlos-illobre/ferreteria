# Preguntas pendientes

> Documento vivo: cuando una pregunta se responde, se pasa al requerimiento correspondiente y se
> **borra de aquí**. Responder por ID con **SI / OK / NO** o con texto. Entre paréntesis, la
> propuesta del analista. Nada se da por aceptado sin respuesta (Constitución, art. 4).

## Cuestionamientos (Constitución, art. 5)

- **Q-69** Solo se vende y se recibe lo que está en alguna lista (RF-VE-06, RF-CO-08). Desventajas:
  1. Si llega una lista con formato nuevo, sus productos **no se pueden vender** hasta que exista el
     parser: esas ventas vuelven al papel.
  2. Si llega mercadería nueva antes que la lista mensual que la incluye, **no entra al stock**: el
     inventario no coincide con el real, que es el objetivo central.
  3. Un proveedor que no manda lista en Excel no puede existir en el sistema.

  (Alternativa: el renglón sin lista se registra igual como producto **provisorio**, con los datos
  leídos de la foto, sin cargar nada a mano; genera anomalía y se vincula solo cuando llega la lista
  que lo contiene. ¿Se mantiene tu regla o la alternativa?)
- **Q-70** Base del precio = precio del último pedido (RF-PR-08). Desventajas:
  1. **Inflación:** si el último pedido fue hace meses, el costo queda viejo y el precio de venta
     sale bajo, mientras la lista vigente ya subió. Contradice el criterio de costo de reposición
     ya decidido (RF-IN-03, RF-CC-04).
  2. Si el proveedor factura un precio distinto del pedido, nadie se entera.

  (Alternativa: base = **precio de lista vigente × (1 − descuento del último pedido** de ese
  producto), y una anomalía si la factura recibida tiene precios distintos de los del pedido.)
- **Q-71** Producto sin pedido: el vendedor aplica a mano el descuento en la venta (RF-PR-08).
  Desventaja: durante meses tendrá que recordar y escribir el descuento de cada proveedor en cada
  venta, y si se olvida, el precio sale caro.
  (Alternativa: ofrecer el descuento del último pedido a ese proveedor como **sugerencia de un toque**, editable.)
- **Q-72** El pedido original decía que el precio manual (RF-PR-05) y el conteo manual (RF-IN-04) eran
  **temporales**; ahora dijiste que la parte manual **siempre** tiene que estar disponible para
  corregir errores. ¿Confirmás el cambio a **permanentes**? (RF-PR-05 es SI: el cambio necesita tu
  confirmación explícita.)

## Aclaraciones

- **Q-73** Cantidades con decimales "redondas": ¿qué valores se permiten? (Cada producto fraccionable
  tiene un **paso** de venta: ej. 100 g, 0,5 m; el paso por defecto de cada unidad se configura en Administración.)
- **Q-74** Avance del inventario: como no se sabe el total real, propongo medir **qué parte de lo que
  se vende está inventariado** (ej. "de los productos vendidos en los últimos 30 días, el 40% ya está
  inventariado") más la cantidad y el valor del stock inventariado. ¿OK, otra métrica, o se quita?
- **Q-75** El 80% de los productos tiene código de barras, pero solo una de las tres listas lo trae.
  Cuando se escanea un código que el sistema no conoce, el vendedor busca el producto por texto y el
  sistema **asocia ese código** al producto para siempre (se hace una sola vez por producto). (OK)
- **Q-76** Sesión de la laptop durante toda la jornada: ¿se bloquea tras un tiempo sin uso? (No)
- **Q-77** Confirmar el tipo propuesto para las respuestas dadas con texto:
  | Requisito | Tipo propuesto |
  |---|---|
  | RF-LP-11 Extraer todo lo que identifica al producto (nombre, marca, presentación, fotos…) | SI |
  | RF-LP-12 Todo en pesos argentinos | SI |
  | RF-LP-16 Ofertas visibles al armar pedidos, no en la venta | SI |
  | RF-IN-04 Conteo: buscar o escanear y cantidad por teclado | SI |
  | RF-IN-09 Compra por caja y venta por unidad, con las unidades por caja de la lista | SI |
  | RF-CC-01 Cliente: nombre y descripción libre | SI |
  | RF-US-05 Sesión de jornada en la laptop | SI |
  | RF-CF-01 Animaciones activables (ahorro de batería) | SI |
  | RF-CF-03 Ningún valor fijo en el código: todo configurable en Administración | SI |
  | RNF-02 UI terminada y validada antes de entregarla; cambios posteriores mínimos | SI |
  | RNF-04 Android + Chrome y laptop con Chrome | SI |
  | RNF-05 Sin integración con terceros del negocio en el MVP | SI |

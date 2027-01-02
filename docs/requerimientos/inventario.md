# IN — Inventario

- **RF-IN-01** `[SI]` El stock se mueve por ventas (resta), recepciones (suma), conteos y bajas.
- **RF-IN-02** `[OK]` Un producto está **no inventariado** (stock desconocido) hasta su primer conteo;
  desde entonces está **inventariado**. Vender un producto no inventariado no es anomalía.
- **RF-IN-03** `[SI]` El inventario se valoriza a **costo de reposición actual** (último costo conocido).
- **RF-IN-04** `[SI]` Conteo: se busca o se escanea el producto y se ingresa la cantidad con el
  teclado. Está **siempre disponible**: es el medio para corregir errores (*excepción permanente a la carga manual*).
  `[SI]` Al guardar, el producto sigue en pantalla con lo guardado, para comprobarlo y corregirlo ahí mismo.
  `[OK]` Corregir es contar de nuevo. Si el conteo anterior todavía no salió (espera su «Deshacer», o falló), el nuevo lo reemplaza:
  se manda uno solo, se compara con el stock de antes de los dos, y «Deshacer» vuelve a ese. Si ya salió, quedan los dos como
  movimientos y rige RF-IN-05. «Contados hoy» muestra cada producto una vez, con su último conteo.
- **RF-IN-05** `[OK]` Si al contar un producto inventariado la cantidad difiere, se corrige y se genera una anomalía.
- **RF-IN-06** `[OK]` Ubicación del producto en el local: texto libre opcional.
- **RF-IN-07** `[OK]` Stock mínimo opcional por producto, en su unidad de venta; los que están por debajo aparecen sugeridos al armar pedidos.
- **RF-IN-08** `[SI]` Bajas por rotura, vencimiento o uso propio, siempre con motivo.
- **RF-IN-09** `[SI]` Algunos productos se compran por caja y se venden por unidad; las unidades
  por caja salen de la lista de precios. Lo que cada unidad de la lista trae en kilos, metros o litros lo dice una persona (RF-VE-18); al recibir se
  multiplica por las dos.
- **RF-IN-10** `[OK]` Indicador de avance del inventario: qué parte de los productos vendidos en
  los últimos N días (configurable, inicial 30) ya está inventariada, más la cantidad de productos
  inventariados y el valor de su stock. (El total real de productos no se puede conocer.)
- **RF-IN-11** `[OK]` Cada producto se muestra con su **foto** en todas las pantallas donde aparece
  (catálogo, venta, conteo, pedidos, recepción, ficha). La foto sale de la lista si la trae (RF-LP-11);
  si no la trae, tocando la miniatura se abre la cámara para sacarla. Sacar una foto nueva reemplaza la anterior. Un producto sin foto muestra una
  cámara que invita a sacarla.
  Cómo se saca, con la cámara de la laptop o con el celular: RF-GE-19.
  `[SI]` La foto **se borra** desde la ventana «La foto», con el mismo permiso que para sacarla. Pregunta antes, y
  después ofrece «Deshacer»: el producto vuelve a la cámara que invita a sacarla en todas las pantallas y dispositivos, y el archivo se
  va del servidor.
  `[OK]` Si no se pudo guardar, el aviso dice por qué y qué hacer, cuando se sabe; una imagen que el navegador no puede abrir lo dice.
- **RF-IN-12** `[OK]` Además de los motivos de RF-IN-08, una baja puede tener el motivo **«Otro»**, que
  se escribe a mano (texto libre corto). Sin ese texto, la baja no se puede guardar.
- **RF-IN-13** `[OK]` Al contar se **sugieren** los productos más vendidos que todavía no se
  contaron, para avanzar primero con los que más pesan en el indicador (RF-IN-10).
- **RF-IN-14** `[OK]` El catálogo se filtra por **sin contar** (RF-IN-02) y **sin stock**.

# IN — Inventario

- **RF-IN-01** `[SI]` El stock se mueve por ventas (resta), recepciones (suma), conteos y bajas.
- **RF-IN-02** `[OK]` Un producto está **no inventariado** (stock desconocido) hasta su primer conteo;
  desde entonces está **inventariado**. Vender un producto no inventariado no es anomalía.
- **RF-IN-03** `[SI]` El inventario se valoriza a **costo de reposición actual** (último costo conocido).
- **RF-IN-04** `[SI]` Conteo: se busca o se escanea el producto y se ingresa la cantidad con el
  teclado. Está **siempre disponible**: es el medio para corregir errores (*excepción permanente a la carga manual*).
- **RF-IN-05** `[OK]` Si al contar un producto inventariado la cantidad difiere, se corrige y se genera una anomalía.
- **RF-IN-06** `[OK]` Ubicación del producto en el local: texto libre opcional.
- **RF-IN-07** `[OK]` Stock mínimo opcional por producto; los que están por debajo aparecen sugeridos al armar pedidos.
- **RF-IN-08** `[SI]` Bajas por rotura, vencimiento o uso propio, siempre con motivo.
- **RF-IN-09** `[SI]` Algunos productos se compran por caja y se venden por unidad; las unidades
  por caja salen de la lista de precios.
- **RF-IN-10** `[OK]` Indicador de avance del inventario: qué parte de los productos vendidos en
  los últimos N días (configurable, inicial 30) ya está inventariada, más la cantidad de productos
  inventariados y el valor de su stock. (El total real de productos no se puede conocer.)
- **RF-IN-11** `[OK]` Cada producto se muestra con su **foto** en todas las pantallas donde aparece
  (catálogo, venta, conteo, pedidos, recepción, ficha). La foto sale de la lista si la trae (RF-LP-11);
  si no la trae, tocando la miniatura se abre la cámara para sacarla (en la laptop también se puede
  elegir un archivo). Sacar una foto nueva reemplaza la anterior. Un producto sin foto muestra una
  cámara que invita a sacarla.
  En la laptop, la ventana abre su cámara y ofrece además **el celular** conectado, o conectarlo (RF-US-06): el celular
  abre la cámara, sobre cualquier pantalla, con el nombre del producto, y manda la foto al sacarla («Reintentar» si no
  llega). La laptop la muestra para revisarla y se guarda ahí, con «Usar esta foto»; o se saca otra. Cancelar en la laptop
  cierra la cámara del celular; cerrar la del celular sin sacar la foto lo avisa en la laptop, que ofrece pedirla de
  nuevo; también mientras espera. La foto no se pierde si el celular se bloquea apenas la sacó, ni si la pestaña de la
  laptop quedó oculta o se cortó la conexión: al volver, la laptop la pide otra vez y el celular la manda de nuevo. Una foto pedida para otro producto o que llega después de cancelar no se usa. Vale también con la cámara de la laptop bloqueada (RF-GE-06); sin
  internet no se ofrece. En los dos dispositivos hace falta «Cambiar productos».
  `[SI]` La foto **se borra** desde la ventana «La foto», con el mismo permiso que para sacarla. Pregunta antes, y
  después ofrece «Deshacer»: el producto vuelve a la cámara que invita a sacarla en todas las pantallas y dispositivos, y el archivo se
  va del servidor.
  `[OK]` Si no se pudo guardar, el aviso dice por qué y qué hacer, cuando se sabe; una imagen que el navegador no puede abrir lo dice.
- **RF-IN-12** `[OK]` Además de los motivos de RF-IN-08, una baja puede tener el motivo **«Otro»**, que
  se escribe a mano (texto libre corto). Sin ese texto, la baja no se puede guardar.
- **RF-IN-13** `[OK]` Al contar se **sugieren** los productos más vendidos que todavía no se
  contaron, para avanzar primero con los que más pesan en el indicador (RF-IN-10).
- **RF-IN-14** `[OK]` El catálogo se filtra por **sin contar** (RF-IN-02) y **sin stock**.

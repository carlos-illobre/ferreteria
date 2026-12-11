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

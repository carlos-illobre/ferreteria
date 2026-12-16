# LP — Listas de precios y catálogo (core)

- **RF-LP-01** `[SI]` Importar listas de precios de proveedores. Cada formato se lee con su parser.
- **RF-LP-02** `[SI]` Nadie configura formatos a mano. Al importar, el sistema prueba los parsers
  existentes; si ninguno reconoce la planilla, la guarda como **pendiente** y genera una anomalía.
  El administrador pide a una IA que genere el parser nuevo y lo integra a `main`. → Q-100
- **RF-LP-03** `[OK]` Cada parser reconoce su formato y declara el proveedor: quien importa solo sube
  el archivo (si es técnicamente viable).
- **RF-LP-04** `[OK]` Al desplegarse un parser nuevo, las planillas pendientes que reconoce se importan
  solas y su anomalía se cierra.
- **RF-LP-05** `[SI]` El parser informa si los precios incluyen IVA y la alícuota de cada producto.
- **RF-LP-06** `[OK]` Si la planilla no indica el IVA, el parser lo fija como dato conocido del
  proveedor. Solo si el parser no lo sabe, se muestra un selector "con IVA / sin IVA" precargado con
  la respuesta de la importación anterior del mismo formato. Si la respuesta cambia, se genera una anomalía.
- **RF-LP-07** `[SI]` Una lista nueva de un proveedor reemplaza a la vigente; se conserva el
  **historial de precios**. Los productos que no aparecen en la lista nueva quedan **discontinuados**
  (no se borran). Las listas llegan aproximadamente una vez por mes.
- **RF-LP-08** `[SI]` Pantalla propia de importación y de **búsqueda en el catálogo** de
  proveedores, aunque el producto no esté en el inventario, para armar pedidos de compra.
- **RF-LP-09** `[OK]` Un mismo artículo ofrecido por varios proveedores se trata como productos
  distintos (sin unificar) en el MVP.
- **RF-LP-10** `[SI]` Formatos de archivo: .xlsx, .xls y .csv.
- **RF-LP-11** `[SI]` El parser extrae **todo lo que identifica al producto y permite buscarlo**:
  proveedor, código del proveedor, nombre, marca, características o presentación (litro, ½ kg,
  unidades…), unidades por caja, código de barras y fotos (si la lista los trae), precio e IVA.
- **RF-LP-12** `[SI]` Todos los precios son en pesos argentinos.
- **RF-LP-13** `[OK]` Los descuentos por cantidad escritos en la descripción se muestran tal cual, sin interpretarlos.
- **RF-LP-14** `[OK]` Los ítems con precio simbólico (ej. $0,01: exhibidores, muestrarios) se importan
  como **no vendibles** y no aparecen en la búsqueda de venta.
- **RF-LP-15** `[OK]` Desde la búsqueda en el catálogo se agrega el producto al pedido en borrador de su proveedor.
- **RF-LP-16** `[SI]` Las **ofertas** con vencimiento que traiga una lista se muestran al armar
  pedidos, no en la pantalla de venta.
- **RF-LP-17** `[SI]` Los precios del catálogo son los de las **listas de los proveedores**: sirven para
  armar los pedidos y para que el vendedor compruebe a mano que el precio de venta está bien calculado.
  Son información **interna**: los clientes no deben verlos (RF-PR-12).
- **RF-LP-18** `[OK]` Se guarda **solo la última planilla importada de cada proveedor**: la nueva
  reemplaza a la anterior. Esa planilla se puede **descargar** desde Planillas. El botón no está en la
  aplicación aprobada: se muestra al responsable con capturas antes de construirlo (RNF-02). → Q-108

## Formatos conocidos
Muestras y particularidades: [`../analisis/muestras/README.md`](../analisis/muestras/README.md).

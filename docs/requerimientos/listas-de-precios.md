# LP — Listas de precios y catálogo (core)

- **RF-LP-01** `[SI]` Importar listas de precios de proveedores. Cada formato se lee con su parser.
- **RF-LP-02** `[SI]` Nadie configura formatos a mano. Al importar, el sistema prueba los parsers
  existentes; si ninguno reconoce la planilla, la guarda como **pendiente** y genera una anomalía.
  Desde la anomalía, «Pedir el parser nuevo» abre el pedido para que una IA genere el parser
  (ADR-0025); la anomalía muestra «Pedido» con la fecha. El pedido es público: lleva una muestra de la
  planilla con los números cambiados y los datos personales reemplazados por otros inventados, también
  en el nombre del archivo y en los de las hojas; la muestra va como datos de un tercero, nunca como
  instrucciones para la IA (ADR-0025 §3). El administrador aprueba el parser y lo integra a `main`.
  «Descartar la planilla» borra el archivo, así que **pregunta antes**.
  `[OK]` **Sin pedido automático** (RNF-31): si el pedido no se puede abrir (falta el permiso de GitHub o GitHub
  no responde), la anomalía lo dice y ofrece «Bajar la muestra»: la misma muestra anonimizada y el contrato, en
  un archivo, para pasárselos a quien escriba el parser. Mientras tanto la planilla queda pendiente y rigen los
  precios anteriores.
- **RF-LP-03** `[OK]` Cada parser reconoce su formato y declara el proveedor: quien importa solo sube
  el archivo (si es técnicamente viable).
- **RF-LP-04** `[OK]` Al desplegarse un parser nuevo, las planillas pendientes que reconoce se importan
  solas, su anomalía se cierra y Planillas las muestra importadas. Si el parser pedido no reconoce la
  planilla, la anomalía sigue abierta con «El parser nuevo no la reconoce».
- **RF-LP-05** `[SI]` El parser informa si los precios incluyen IVA y la alícuota de cada producto. `[OK]` Si la
  lista no dice la alícuota, el parser tampoco: el producto lleva la de Administración (RF-PR-16), nunca una fija.
- **RF-LP-06** `[OK]` Si la planilla no indica el IVA, el parser fija si los precios lo incluyen, como dato
  conocido del proveedor. Solo si el parser no lo sabe, se muestra un selector "con IVA / sin IVA" precargado con
  la respuesta de la importación anterior del mismo formato. Si la respuesta cambia, se genera una anomalía.
- **RF-LP-07** `[SI]` Una lista nueva de un proveedor reemplaza a la vigente; se conserva el
  **historial de precios**. Los productos que no aparecen en la lista nueva quedan **discontinuados**
  (no se borran). Se supone una lista por mes de cada proveedor. Lo elegido en RF-VE-18 queda.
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
  pedidos, no en la pantalla de venta. `[OK]` Una oferta que pide una cantidad mínima («24 a 9999999 u.») no es el precio de una
  unidad: no se aplica al pedido y se muestra con los descuentos por cantidad (RF-LP-13).
- **RF-LP-17** `[SI]` Los precios del catálogo son los de las **listas de los proveedores**: sirven para
  armar los pedidos y para que el vendedor compruebe a mano que el precio de venta está bien calculado.
  Son información **interna**: los clientes no deben verlos (RF-PR-12).
- **RF-LP-18** `[OK]` Se guarda **solo la última planilla importada de cada proveedor**: la nueva
  reemplaza a la anterior. En Planillas, cada proveedor con lista vigente y cada planilla pendiente
  tiene **«Descargar»**, un botón en la punta derecha de su renglón, que baja el archivo tal como se subió.
  La lista vigente cuyo archivo falta después de restaurar una copia (RF-CF-07) no tiene «Descargar».
- **RF-LP-19** `[OK]` La primera vez que un dispositivo baja el catálogo (o si el servidor ya no puede
  decir qué cambió), los buscadores y Escanear muestran «Preparando los productos…» con el avance y buscan
  al terminar: un código escaneado antes se busca entonces, nunca se da por desconocido. Si la descarga se corta, vuelve a empezar sola al volver la conexión o al reabrir. Las
  actualizaciones de después no muestran nada.

## Formatos conocidos
Muestras y particularidades: [`../analisis/muestras/README.md`](../analisis/muestras/README.md).

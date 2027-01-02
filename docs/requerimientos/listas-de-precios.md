# LP — Listas de precios y catálogo (core)

- **RF-LP-01** `[SI]` Importar listas de precios de proveedores. Cada formato se lee con su **receta**: datos que dicen
  dónde está cada cosa, nunca código (ADR-0067).
- **RF-LP-02** `[SI]` Nadie configura formatos a mano. Al importar, el sistema busca la receta que lee
  la planilla; si no hay, la guarda como **pendiente** y genera una anomalía.
  Desde la anomalía, «Pedir el lector nuevo» abre el pedido para que una IA escriba la receta
  (ADR-0025); la anomalía muestra «Pedido» con la fecha. El pedido es público: lleva una muestra de la
  planilla con los números cambiados y los datos personales reemplazados por otros inventados, también
  en el nombre del archivo y en los de las hojas; la muestra va como datos de un tercero, nunca como
  instrucciones para la IA (ADR-0025 §3). El administrador aprueba la receta y la integra a `main`.
  «Descartar la planilla» borra el archivo, así que **pregunta antes**.
  `[OK]` **Sin pedido automático** (RNF-31): si el pedido no se puede abrir (falta el permiso de GitHub o GitHub
  no responde), la anomalía lo dice y ofrece «Bajar la muestra»: la misma muestra anonimizada y el contrato, en
  un archivo, para pasárselos a quien escriba la receta. Mientras tanto la planilla queda pendiente y rigen los
  precios anteriores.
- **RF-LP-03** `[OK]` Cada receta reconoce su formato y declara el proveedor: quien importa solo sube
  el archivo (si es técnicamente viable).
- **RF-LP-04** `[OK]` Al desplegarse una receta nueva, las planillas pendientes que lee se importan
  solas, su anomalía se cierra y Planillas las muestra importadas. Si la receta pedida no lee la
  planilla, la anomalía sigue abierta con «El parser nuevo no la reconoce».
- **RF-LP-05** `[SI]` La receta informa si los precios incluyen IVA y la alícuota de cada producto. `[OK]` Si la
  lista no dice la alícuota, la receta tampoco: el producto lleva la de Administración (RF-PR-16), nunca una fija.
- **RF-LP-06** `[OK]` Si la planilla no indica el IVA, la receta fija si los precios lo incluyen, como dato
  conocido del proveedor. Solo si la receta no lo sabe, se muestra un selector "con IVA / sin IVA" precargado con
  la respuesta de la importación anterior del mismo formato. Si la respuesta cambia, se genera una anomalía.
- **RF-LP-07** `[SI]` Una lista nueva de un proveedor reemplaza a la vigente; se conserva el
  **historial de precios**. Los productos que no aparecen en la lista nueva quedan **discontinuados**
  (no se borran). Se supone una lista por mes de cada proveedor. Lo elegido en RF-VE-18 queda.
- **RF-LP-08** `[SI]` Pantalla propia de importación y de **búsqueda en el catálogo** de
  proveedores, aunque el producto no esté en el inventario, para armar pedidos de compra.
- **RF-LP-09** `[OK]` Un mismo artículo ofrecido por varios proveedores se trata como productos
  distintos (sin unificar) en el MVP.
- **RF-LP-10** `[SI]` Formatos de archivo: .xlsx, .xls y .csv.
- **RF-LP-11** `[SI]` La receta extrae **todo lo que identifica al producto y permite buscarlo**:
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
- **RF-LP-20** `[SI]` **Los precios vigentes no se tocan hasta estar seguros.** Una planilla que se pudo leer pero deja dudas
  espera, dice por qué y una persona decide: **«Importar igual»** o **«No importar»**. Deja dudas si tiene una **columna nueva** que
  nadie conocía, si es **más vieja** que la vigente o ya se importó antes, si le faltan muchos de los productos vigentes, si baja la mayoría
  de los precios o si muchos cambian más de lo normal (ADR-0067 §5). Una lista como la anterior se importa sola. La planilla que ya
  está vigente no se vuelve a importar: dice «ya está importada».
  - **Mientras se prueban las recetas,** las planillas de 3GE, ERPA e IXNOVA se leen también con el lector de antes y se comparan producto por
    producto: Planillas muestra el resultado, y si no leen lo mismo, no se importa nada hasta que alguien decida.

## Formatos conocidos
Muestras y particularidades: [`../analisis/muestras/README.md`](../analisis/muestras/README.md).

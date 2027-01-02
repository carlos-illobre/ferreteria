# LP — Listas de precios y catálogo (core)

- **RF-LP-01** `[SI]` Importar listas de precios de proveedores. Cada formato se lee con su **receta**: datos que dicen
  dónde está cada cosa, nunca código (ADR-0067).
- **RF-LP-02** `[SI]` Nadie configura formatos a mano. Al importar, el sistema busca la receta que lee la planilla. **Si no hay, la escribe una IA**
  (ADR-0067 §8): quien la subió ve «Recibida, la estamos procesando», el sistema pregunta lo que haga falta (RF-LP-21) y la importa. Las
  próximas listas de ese formato usan la receta, sin IA. «Rehacer la receta» la escribe otra vez, y mientras tanto sigue la de ahora.
  - La IA tiene su modelo y su clave en Claves de servicios. Recibe solo celdas de la planilla, sin datos de contacto.
  - **Sin la clave,** la planilla queda esperando y dice quién puede cargarla; si un lector de antes conoce el formato, se puede elegir
    «Importar con el lector de antes».
  - Lo que no se puede leer dice por qué, abre una anomalía y los precios siguen. Desde la anomalía, «Pedir el lector nuevo» abre un pedido público con una muestra
    de la planilla con los números cambiados y los datos personales reemplazados por otros inventados (ADR-0025 §3), y
    «Descartar la planilla» borra el archivo, así que **pregunta antes**.
  - `[OK]` **Sin pedido automático** (RNF-31): si el pedido no se puede abrir, la anomalía lo dice y ofrece «Bajar la muestra».
- **RF-LP-03** `[OK]` Cada receta reconoce su formato y declara el proveedor: quien importa solo sube
  el archivo (si es técnicamente viable).
- **RF-LP-04** `[OK]` Al desplegarse una receta nueva, las planillas pendientes siguen su camino solas: la que no deja dudas se importa, su anomalía se cierra
  y Planillas la muestra importada. Si la receta pedida no la lee, la anomalía sigue abierta con «El parser nuevo no la reconoce».
- **RF-LP-05** `[SI]` La receta informa si los precios incluyen IVA y la alícuota de cada producto. `[OK]` Si la
  lista no dice la alícuota, la receta tampoco: el producto lleva la de Administración (RF-PR-16), nunca una fija.
- **RF-LP-06** `[OK]` Si los precios incluyen IVA se pregunta **siempre** con la primera lista de un proveedor. Después vale lo que diga la planilla o, si no lo
  dice, esa respuesta, sin preguntar de nuevo. Se vuelve a preguntar si la planilla dice otra cosa o si casi todos los precios se mueven en lo que suma un IVA.
  Una respuesta equivocada se **corrige desde Planillas**: los precios se recalculan como si se hubiera importado así, y el cambio genera una anomalía.
- **RF-LP-07** `[SI]` Una lista nueva de un proveedor reemplaza a la vigente; se conserva el
  **historial de precios**. Los productos que no aparecen en la lista nueva quedan **discontinuados**
  (no se borran). Se supone una lista por mes de cada proveedor. Lo elegido en RF-VE-18 queda.
- **RF-LP-08** `[SI]` Pantalla propia de importación y de **búsqueda en el catálogo** de
  proveedores, aunque el producto no esté en el inventario, para armar pedidos de compra.
- **RF-LP-09** `[OK]` Un mismo artículo ofrecido por varios proveedores se trata como productos
  distintos (sin unificar) en el MVP. Si el proveedor le cambia el código a un producto y deja el nombre, se pregunta si es el mismo: así conserva su stock.
- **RF-LP-10** `[SI]` Formatos de archivo: .xlsx, .xls y .csv. Otro con uno de esos nombres (.ods, .xlsb, una página web) no se importa: se pide
  guardarlo de nuevo como Excel.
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
- **RF-LP-20** `[SI]` **Los precios vigentes no se tocan hasta estar seguros.** Un precio mal importado es inaceptable: una lista que deja una sola duda
  espera. Una lista **más vieja** que la vigente, también la que quedó esperando mientras entraba otra, no se importa sola nunca: el «sí» de una persona vale solo contra la lista vigente en ese momento. La que ya está vigente no se vuelve a
  importar: dice «ya está importada», quién la subió y cuándo.
- **RF-LP-21** `[SI]` **Lo que no está claro se pregunta, nunca se inventa.** Los siete controles y qué atrapa cada uno están en ADR-0067 §5.
  - Cada pregunta muestra la fila de la planilla y ofrece los valores que hay en ella, «Ninguno de estos» (con una línea para contarlo) y «No sé», que la deja para
    cualquiera que importe listas. No hay chat. También se puede señalar la celda correcta.
  - Con la primera lista de un proveedor se pregunta siempre, sin decir qué leyó el sistema: cuánto cuestan tres productos, si los precios incluyen IVA
    y, si hay bultos, de cuántas unidades es el precio. Se eligen los productos donde más se notaría un error.
  - Un precio que salta se pregunta de cuánto a cuánto. Solo se ofrecen las columnas que pueden ser un precio, y lo que no encaja se pregunta una vez más.
  - Cualquier texto nuevo fuera de los productos se pregunta una sola vez.
  - Una respuesta vale para todas las filas con la misma causa, y dice cuántas son. Nunca escribe un valor: elige una celda o deja el producto con su precio de antes,
    marcado **«sin actualizar»**.
  - Lo contestado vale para lo que se vio. Cada mes no se pregunta otra vez por una columna, una hoja o una nota que no hace falta; por un producto, sí. Queda en Actividad quién contestó y qué.
  - **«Deshacer».** La última respuesta se puede deshacer hasta que la lista se importa, y solo quien la dio. Después de la última hay 10 segundos antes de importar, sin otra confirmación.
  - Con más de diez causas distintas no se pregunta: se dice que no entendemos el formato.
- **RF-LP-22** `[SI]` **Se comprueba contra la planilla.** La abren dos programas distintos: si no leen lo mismo, o uno no puede, espera y dice por qué (ADR-0067, punto 9). Con lo que quedó guardado se rehace la planilla y se compara celda por celda con la original, tal como se ve al
  abrirla. Si una sola no coincide, no se guarda nada. Planillas dice «Coinciden N celdas de datos». De cada precio se guarda la hoja, la fila y la columna.
- **RF-LP-23** `[SI]` **«En la planilla de ERPA · fila 214».** Desde la ficha de un producto, en Listas de precios y en Vender, se ve su fila como la mandó el proveedor,
  con sus títulos, y marcada la celda de donde salió el precio. Sale del archivo en ese momento, buscando el código: nunca de lo que se leyó al importar.
  - Si el código está en varias filas se muestran todas; si no está, lo dice. Dice la fecha de la lista, si hay columnas escondidas y si hay una lista más nueva sin importar.
  - Si el archivo ya no está, lo dice. Si el producto ya no viene en la lista o quedó «sin actualizar», también, con la fecha de la lista de su precio.
  - «Ver en la planilla» la abre en esa fila y «Descargar» baja el archivo, cada una con su permiso de hoy. Muestra el costo: solo con el ojo abierto.
- **RF-LP-24** `[SI]` **«Está mal».** Quien ve esa fila puede avisar que el precio está mal, con una línea opcional. Abre una anomalía, queda en Actividad y el producto dice
  **«precio en duda»** en su ficha, en los buscadores y en la venta, que no se bloquea, hasta que alguien que importe listas lo resuelva. «Corregido» solo se acepta si el precio ya es otro. Avisar dos veces no abre dos.

## Formatos conocidos
Muestras y particularidades: [`../analisis/muestras/README.md`](../analisis/muestras/README.md).

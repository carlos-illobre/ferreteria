# VE — Ventas

- **RF-VE-01** `[SI]` Buscar productos por texto o por código de barras, escaneado con la cámara
  del celular o de la laptop. Se encuentran aunque su stock sea 0 o desconocido. `[OK]` Cada
  resultado muestra nombre, marca, presentación, proveedor, precio sugerido, stock (o "sin contar")
  y si está discontinuado.
- **RF-VE-02** `[SI]` Vender un producto sin stock está permitido: la venta se registra y descuenta stock.
- **RF-VE-03** `[SI]` Toda venta lleva factura: se registra si es **Factura A** (empresa con CUIT,
  responsable inscripto) o **Factura B** (consumidor final), como dato informativo. No hay venta sin
  factura. El sistema **no emite** facturas.
  `[SI]` El tipo se elige solo: **A** si la venta es a un cliente cargado como responsable inscripto
  con CUIT (RF-CC-01); si no, **B**. El vendedor puede cambiarlo en esa venta.
  `[OK]` En **cualquier** venta se puede indicar, opcionalmente, un cliente cargado; sin cliente, la
  venta es de «Cliente de mostrador». `[SI]` Si no está cargado, se carga desde ahí, sin salir de la venta, con el mismo
  formulario de Clientes, y queda elegido; lo ofrece solo a quien tiene «Cambiar clientes».
- **RF-VE-04** `[SI]` Medios de pago: efectivo, Mercado Pago, transferencia, tarjeta de débito,
  tarjeta de crédito y cuenta corriente. **Un medio por venta.** Solo se registra el medio (sin
  integración). Nunca se guardan datos de tarjetas. En cuenta corriente se elige el cliente.
- **RF-VE-05** `[SI]` Si se corta internet se vende en papel; después se cargan esas **ventas
  diferidas** con su fecha real. `[OK]` Se le saca una **foto a la hoja del cuaderno** (RF-GE-19) y se leen
  sus ventas (productos, cantidades, precios y medio de pago); el vendedor revisa lo leído, corrige
  lo que haga falta y las guarda. También se pueden cargar a mano. *Excepción a la carga manual,
  justificada por la falta de modo offline.* Con la
  ampliación [sin internet](sin-internet.md), el papel queda para lo que ella no cubre.
  `[OK]` Hasta 7 días atrás (configurable); quedan marcadas en Ventas del día y en la auditoría; se
  respeta el precio anotado en papel. Su costo es el de la lista de ese día (ADR-0039 §2).
  `[OK]` **Se ve mientras se lee:** «Subiendo la foto», con lo que ya subió; «Mirando la hoja…»; y cada venta aparece al final de la planilla
  apenas está leída, con su producto y «Leyendo… 4 ventas». Esas no se cambian ni se guarda nada hasta que termina («Se leyeron 9 ventas ·
  revisalas»); lo que la persona ya tenía sigue arriba, se puede cambiar y no se mueve. «Dejar de leer» no
  espera más. Si se corta a la mitad, o se deja de leer, lo leído queda para corregirlo, con «Se cortó: pueden faltar ventas»:
  - **«Reintentar», u otra foto,** lee de nuevo la misma hoja y reemplaza lo leído. Lo que la persona corrigió queda como lo dejó, lo que
    quitó no vuelve, y si se corta otra vez no queda menos que antes. Una venta es la misma por su lugar en la hoja y por lo que dice,
    aunque cambie una letra; ante la duda quedan las dos, y la nueva dice «Puede estar repetida».
  - Si en la otra foto no están esas ventas, es de otra hoja: suma, y lo leído antes queda.
  - **«Dejar lo leído»** cierra el aviso: desde ahí, otra foto es de otra hoja y suma.

  Cerrar la ventana descarta la lectura (RF-GE-07).
  Cada renglón leído muestra siempre «En el cuaderno: …», y su producto viene como dicen RF-VE-16 y RF-VE-17.
- **RF-VE-16** `[SI]` **El producto del cuaderno, por parecido.** Lo anotado («torn. 8x50», «lijas 120») no tiene que coincidir con el
  nombre del catálogo: sin IA, se busca el más parecido.
  - `[OK]` **Uno claro** viene elegido y marcado «Para revisar»; «Está bien» lo confirma. **Varios parecidos:** queda el texto y se muestran
    los mejores, hasta cinco, con nombre, marca, proveedor y precio; uno se elige con un toque o con las flechas y Enter. **Ninguno:**
    queda el texto y se busca como siempre. Nada se guarda sin que la persona toque «Guardar».
  - `[OK]` **Ante la duda, muestra.** Se elige solo si todo lo escrito está en el producto, sus medidas incluidas, si está escrita la
    primera palabra de su nombre, si nada del producto lo contradice y si ningún otro tiene también todo lo escrito. Un discontinuado se
    muestra, nunca se elige solo.
  - `[OK]` **Las medidas son estrictas:** «8x40» nunca es «8x50». «8 x 50», «8x50» y «8×50» son la misma; también «1/2"» y «1/2
    pulgada», «2,5 mm» y «2.5mm», «20 m» y «20 mts». «.8» y «,8» son 0,8.
  - `[OK]` **Una letra sola cuenta:** «llave T» no es «Llave L». También «sin» y cuántos son: «cerradura manija» no es la «SIN manija», ni
    «un punto» el de «dos puntos». Un número solo nunca es lo que trae el paquete ni lo que pesa («tarugo 10» no es el «x 10 un»), y es la
    primera medida («cable 2,5» no elige el «2 x 2,5»). «3M» puede ser la marca o tres metros: se muestra lo que haya de las dos.
  - `[OK]` Sabe de plurales, de abreviaturas y de una letra mal escrita en palabras largas, si suena igual («adhezivo»). Vale más una palabra rara en el catálogo que una común.
  - `[OK]` Entre los igual de parecidos, primero el que tiene un precio cercano al anotado (con alguna de las ganancias de
    Administración, o la última suya) y después el más vendido (RF-VE-14). Ordenan; nunca eligen.
- **RF-VE-17** `[SI]` **Como la vez pasada.** Lo que una persona elige para un texto del cuaderno se recuerda: la próxima vez viene
  elegido y marcado «Como la vez pasada». Elegir otro lo reemplaza.
  - `[OK]` **El mismo texto, letra por letra y número por número:** «llave T 10» no es «llave L 10», ni «tornillos», «torn.». Solo dan
    igual las mayúsculas, los acentos, los espacios y cómo se escribe una medida («Torn. 8 x 50» es «torn 8x50»).
  - `[OK]` Si el producto dice algo distinto de lo escrito (otra medida, otra letra, un «sin»), es el primero para elegir, sin elegirlo.
  - `[OK]` Se aprende al **guardar** las ventas, y solo de lo que una persona eligió o confirmó con «Está bien»; de uno «Para
    revisar» que nadie tocó, nada.
  - `[OK]` Mandan las reglas de la aplicación: uno vinculado a otro es ese otro (RF-CO-08); uno que no se vende no viene; uno
    discontinuado es el primero para elegir, sin elegirlo.
  - `[OK]` Se guarda solo el texto del producto. Uno que nombra a un cliente cargado, o al que la lectura reconoció, no se guarda.
  - `[OK]` Se olvida a los dos años sin usarse. Como mucho, 5.000 textos, y 200 renglones de cada vez que se guarda.
- **RF-VE-06** `[OK]` Solo se venden productos de alguna lista de proveedor o productos provisorios (RF-CO-08).
- **RF-VE-07** `[SI]` Cantidades con decimales para productos fraccionables, siempre en valores
  "redondos" (100 g sí, 78 g no). `[OK]` Cada producto fraccionable tiene un **paso de venta**
  (ej. 100 g, 0,5 m); el paso por defecto de cada unidad se configura en Administración.
  En la computadora la cantidad también se escribe; si no es un múltiplo del paso, no cambia.
  Vale con Enter o al salir de la caja, no con cada número.
  La unidad de cada producto: RF-VE-18.
- **RF-VE-18** **En qué unidad se vende cada producto:**
  - `[SI]` Si la lista no lo dice, se elige con un desplegable chico, como el de la ganancia: **Unidades, Metros, Kilos o Litros**. Está
    en Vender, en la ficha del producto y en su ventana.
  - `[SI]` Al elegir metro, kilo o litro se pregunta **una vez** «¿Cuánto trae lo que dice la lista?», con 1 puesto y la cuenta a la vista:
    «$ 50.000 ÷ 25 kg = $ 2.000 por kilo». Queda recordado en ese producto para siempre, también con una lista nueva. Volver a
    Unidades no pregunta nada, salvo que cambie un stock contado.
  - `[OK]` Desde ahí, **todo lo de la venta es por esa unidad:** precio, costo, precio sugerido por el proveedor, precio a mano, paso de la
    cantidad, stock y mínimo. El precio por unidad no se redondea: una bolsa entera vale lo mismo de una manera que de la otra.
  - `[OK]` El stock contado se convierte por lo que trae, y se muestra antes de aceptar: «4 un. → 100 kg».
  - `[OK]` **Comprar sigue siendo por lo que vende el proveedor** (la bolsa): pedido, precio, descuentos y factura. Al recibir, cada una suma lo
    que trae. El sugerido por mínimo va en bolsas enteras, para arriba.
  - `[OK]` **Lo que ya se vendió queda en su unidad:** así se ve, se devuelve y se debe (RF-CC-04). Una venta empezada, sin internet o en otra
    pantalla con la unidad de antes es la misma mercadería por la misma plata: 1 bolsa sale como 25 kg del stock.
  - `[OK]` **Cambiar cuánto trae, en la misma unidad,** con stock contado o un mínimo, pregunta qué pasó, con el resultado de cada respuesta a la vista y
    ninguna elegida de antemano: «Estaba mal cargado: 4 kg → 100 kg» o «Ahora trae otra cantidad: el stock queda en 4 kg».
  - `[OK]` **Ventas en papel:** cada renglón queda en la unidad con que se mostró. Si el precio anotado se parece al de la bolsa y no al del kilo, lo dice
    («Parece el precio de los 25 kg») y con un toque se toma así: «2» son 2 de 25 kg, a lo anotado.
  - `[OK]` Con «Deshacer», que trae el stock y el mínimo de antes, exactos. Se guarda antes de mostrarse: sin internet no se cambia. Permiso: «Cambiar productos»; sin él, o si la unidad la da la
    lista, se ve sin botón. Hoy ninguna lista la da.
- **RF-VE-08** `[SI]` Anular una venta o registrar una devolución, con motivo; el producto vuelve
  al stock; queda en la auditoría.
  `[OK]` Lo devuelto de una venta en cuenta corriente deja de deberse, a lo que vale ese día (RF-CC-04); lo ya pagado
  de esa venta cuenta para lo que el cliente se queda (RF-CC-05).
  `[SI]` Al **anular** una venta en cuenta corriente que el cliente ya pagó, entera o en parte, **se le devuelve lo que
  había pagado de ella**, por el mismo medio de cada pago, el día que se anula. Al **devolver** algunos productos se le
  devuelve lo que pagó de más por lo que se queda. Esa plata no paga otras compras que deba: quedan como estaban, y nadie
  tiene plata a favor.
  `[OK]` Lo que se queda vale a precio de hoy mientras la venta se deba en parte (RF-CC-04). De una venta pagada entera se
  devuelve, de lo pagado, la parte que los productos que vuelven tenían en la venta, aunque el precio haya cambiado. Con
  dos medios, sale primero del último pago, y nunca más de lo que se pagó con cada uno. Menos de medio peso no se devuelve.
  `[OK]` La ventana dice cuánto hay que devolver y por qué medio **antes de confirmar**. Si
  mientras tanto cambia (otro pago, otro precio, otra devolución), no se anula ni se devuelve nada: dice lo nuevo y pide
  confirmar otra vez.
  `[SI]` Al **anular una venta en papel un día posterior al suyo**, la ventana pregunta «¿Se devolvió la plata?», sin nada elegido
  de antemano: puede haberse cargado por error. Con «Sí», sale de la caja de hoy por el medio con que se pagó. Con «No», la caja
  no cambia: la venta queda anulada, el producto vuelve al stock, y lo dicen Actividad y la venta («No se devolvió la plata.»). No
  se pregunta el mismo día, ni en una venta en cuenta corriente, ni si ya se devolvió todo.
  Si la pantalla quedó abierta desde el día de la venta, no se anula nada: la ventana se abre otra vez y pregunta.
- **RF-VE-09** `[OK]` Cierre de caja diario por medio de pago; las diferencias generan una anomalía.
  `[SI]` **La plata cuenta en la caja del día en que se mueve, por el medio con que se mueve.** Lo que un cliente paga de su
  cuenta corriente entra el día que se cobra. Lo que se devuelve sale el día que se devuelve: de una cuenta corriente
  (RF-VE-08) o de una venta ya cobrada, que en la caja de su día queda como estaba, cerrada o no. Un cierre ya
  registrado no cambia. Lo vendido sigue otra regla: una venta anulada o devuelta deja de contar en el día en que se vendió.
  `[OK]` De un medio nunca se espera menos de cero. La caja dice en palabras lo que entró de cuentas corrientes, lo que salió
  por devoluciones y lo de ese día que se devolvió después.
  `[SI]` **Si nadie la cerró, se cierra sola** antes de registrar la primera venta de un día posterior, con la fecha y la hora de la última venta
  de ese día, y queda como anomalía.
  - `[OK]` **No cuenta la plata:** dice «Cerrada sola con la última venta · lun 18:42, sin contar», nunca que coincidió ni que falta, y guarda
    lo que tendría que haber de cada medio. Lo que se movió ese día después de la última venta también cuenta.
  - `[OK]` **Se puede contar después:** «Contar y cerrar la caja», en ese día, hace un cierre común, y su anomalía se cierra sola. «Deshacer» la
    vuelve a dejar sin contar.
  - `[OK]` La última venta vale aunque se haya anulado. Una en papel no tiene hora: vale la de cuando se cargó, si fue ese mismo día. Sin
    ventas, o si todas se cargaron en papel otro día, se cierra a la hora en que se abrió, y dice cuál de las dos.
  - `[OK]` Lo que llega después de cerrarse sola, también en papel, se dice en ese día y en su anomalía, que siempre muestra lo de ahora.
  - `[OK]` Se cierran todos los días que quedaron abiertos, no solo el anterior.
- **RF-VE-10** `[SI]` Si se escanea un código de barras desconocido, el vendedor busca el producto por
  texto y el sistema **asocia ese código** al producto para siempre. Así se van cargando los códigos
  a medida que se vende o se cuenta (la mayoría de las listas no los trae). *Carga manual mínima,
  una sola vez por producto.*
  `[SI]` Un código **se quita** donde se ve (la ventana que abre el botón del código y la ficha del producto), cada uno por
  separado, con el mismo permiso que para asociarlo («Cambiar productos»). Pregunta antes, y después ofrece «Deshacer»; si
  no se pudo deshacer, lo dice. Desde ahí,
  escanearlo dice que no se conoce y se le puede dar a otro producto. Si vino con la lista del proveedor, la próxima
  lista **no lo trae de vuelta**, tampoco si mientras tanto se le asoció otro. Una venta ya hecha con ese código no cambia: guarda el producto, no el código.
- **RF-VE-12** `[OK]` Ventas del día: se filtran por medio de pago (efectivo, digitales, a cuenta) y
  se ven las anuladas. También se pueden ver las ventas y la caja de **otro día**, eligiendo la fecha.
- **RF-VE-13** `[OK]` **Apertura de caja:** se registra la hora y el fondo de cambio con el que
  empieza el día; el cierre (RF-VE-09) lo tiene en cuenta.
  `[SI]` **Si nadie la abrió, se abre sola con la primera venta,** con la fecha y la hora de esa venta. Primero se cierra la que haya quedado
  abierta (RF-VE-09), después se abre, y después se registra la venta. Todo queda como anomalía.
  - `[OK]` Toma el cambio de la última apertura. Hasta que alguien cuente la caja de ese día, quien tiene «Caja» lo puede corregir, también si ya se cerró sola: lo
    que tendría que haber se corrige con él. Quién, el de antes y el nuevo quedan en Actividad. «Abrir la caja» mandado justo después de que se abrió sola hace lo mismo.
  - `[OK]` Lo hace cualquiera que vende, aunque no tenga «Caja». Va todo junto con la venta: si la venta no se registra, no pasa nada.
  - `[OK]` **Una venta hecha sin internet es de su día.** Si es de un día anterior no abre ni cierra la caja de hoy: abre la de su día, si no
    tenía, y la venta siguiente la cierra. Si esa caja ya estaba cerrada, dice qué llegó después (RF-SC-18).
  - `[OK]` Las ventas en papel de hoy abren la caja, a la hora en que se cargan. Las de días anteriores no abren ni cierran nada. Un pago de cuenta
    corriente, una devolución y una anulación tampoco.
  - `[OK]` Si la venta se anula, la caja queda abierta. Si se toca «Deshacer» antes de que salga, no se llega a abrir.
  - `[OK]` Con el reloj del servidor recién corrido no se abre ni se cierra sola por un día (RNF-33): se vende igual, y se puede abrir a mano.
- **RF-VE-14** `[SI]` **Orden del buscador de productos.** De los productos que tienen todo lo escrito (RF-VE-01), los
  cinco que se muestran salen en este orden; cada punto desempata al anterior:
  1. **Los que mejor coinciden:** primero lo escrito como palabra entera, después al principio de una palabra, después
     adentro. «8mm» y «8"» son un 8 entero; «18mm», «800» y «3/8"», no. El plural en «s» o «es» es la misma palabra:
     «tornillo» encuentra entero a «Tornillos» (desde cuatro letras), y «tornillos» encuentra también a «Tornillo».
  2. **Los que hay.** Uno sin contar cuenta como que hay; solo va después el que se sabe que no tiene stock. **Al armar
     un pedido a un proveedor esto no se mira:** lo que falta es justo lo que se busca.
  3. **Los más vendidos:** en cuántas ventas estuvo cada uno en los 90 días anteriores a hoy, sin las anuladas.
     Uno sin ventas, por ejemplo uno nuevo, va después de los vendidos.
  4. **Los que tienen antes en el nombre** la primera palabra escrita: con «silicona», «Silicona neutra» antes que
     «Cinta de silicona».
  5. **Un desempate fijo:** nombre, marca, código, presentación y proveedor, por orden alfabético. No cambia al importar
     una lista de nuevo.

  `[OK]` Es el mismo orden en la computadora y en el celular, y también sin internet, con lo último que recibió el
  dispositivo. `[SI]` **La lista de Productos busca igual:** con algo escrito, las mismas palabras encuentran los mismos
  productos y en el mismo orden; ahí se ven todos y no cinco, con sus filtros. Sin nada escrito, queda como estaba.
  `[OK]` Lo escrito se marca en negrita en los dos lugares, también cuando un plural encuentra un singular. Mientras lo
  escrito y los filtros no cambian, la lista no se reordena: si algo cambia (una venta, un conteo, una importación), cada
  producto se actualiza en su lugar y los que aparecen van al final. `[OK]` Los dispositivos reciben los más vendidos como una lista de productos ordenada, **sin cantidades ni
  importes**. El orden solo ya deja ver cuáles se venden más: lo ve cualquiera que use el buscador, aunque no pueda ver
  Reportes. Se acepta.
- **RF-VE-21** `[SI]` **Buscar productos por voz.** En la caja de cada buscador de productos hay **un solo micrófono**, a la derecha; escanear
  sigue a la izquierda. Se toca, se habla, y termina solo al callarse, o con otro toque. **Nunca escucha de corrido ni se prende solo.** Lo
  dicho aparece en la caja mientras se dice, y al final se busca **igual que si se hubiera escrito**: no suma ni abre nada, y el texto queda
  para corregirlo.
  - `[OK]` **Dónde:** Vender, Productos, Inventario, Pedido, Recepción a mano, y las ventanas que buscan un producto (dar de baja, código
    desconocido, elegir otro en Anomalías). En la computadora y en el celular. No está en «Cargar ventas en papel», que tiene una caja por renglón.
  - `[OK]` **Mientras escucha,** el micrófono toma el color de la marca y la caja dice «Te escucho…». Escribir, Esc o cualquier ventana
    que se abre (también la de escanear) lo apagan en el momento, igual que irse de la pantalla o esconderla. Como mucho, 20 s.
    Terminar nunca lo prende: un Enter que llega tarde no hace nada. Un lector de códigos con el cursor en el micrófono lo apaga, y el código
    va a la caja.
  - `[OK]` **Lo dicho se busca como lo escriben las listas:** «ocho por cincuenta» es «8 x 50»; «media pulgada», «1/2»; «seis pulgadas», «6"»;
    «dos y medio milímetros», «2,5 mm»; «doscientos ochenta mililitros», «280 ml»; «eme ocho», «M8»; «pe ve ce», «PVC»;
    «número ocho», «Nº 8»; «1.500 watts», «1500 w». Salen «de», los
    artículos y «buscá». Si así no encuentra, prueba otras formas de escribirlo («2.5», «6 pulg», sin la unidad, tal cual se dijo) y las
    otras formas en que el dictado lo entendió, y usa la primera que encuentra algo.
  - `[OK]` **Si no se puede,** siempre se sigue escribiendo: sin dictado en el navegador, o si el servidor no deja usarlo, no hay micrófono; sin internet, está apagado y dice
    por qué; bloqueado o sin micrófono, una ventana dice qué hacer, como la de la cámara (RF-GE-06); si no oyó nada, «No te escuché», y la
    caja queda como estaba; si falla, lo dice.
  - `[OK]` Su tecla es Alt + H en toda la aplicación (RF-TE-20), y se cambia en «Atajos de teclado».
  - `[OK]` El audio lo pasa a texto Chrome, con Google: Ferrebress no lo recibe ni lo guarda (ADR-0066).
- **RF-VE-15** `[SI]` **Confirmar antes de cobrar:** «Cobrar» muestra antes una ventana, «¿Cobrar $ 95.000?», con lo que es
  fácil equivocar: cómo paga, la factura, el cliente y cuántos productos lleva. «Volver» deja la venta como estaba;
  «Cobrar» la cobra, con su «Deshacer». Vale en la computadora y en el celular, en cuenta corriente y en un corte.
  - **Lo que muestra es lo que se cobra.** Si mientras tanto cambia un precio, la factura, el cliente, el medio de pago o
    los productos, no se cobra: la ventana sigue abierta con lo nuevo, lo dice y pide confirmar otra vez.
  - Un renglón con más de uno muestra su cantidad («Cable… 12 m»), y arriba dice cuántas unidades hay en total: «3 productos
    · 14 unidades». Lo que va por metro, kilo o litro no suma unidades.
  - En sus primeros 0,6 s, y cada vez que cambia lo que muestra, no toma ni un clic ni un Enter: eran para lo de antes.
    Tampoco se cierra con un clic afuera: es el segundo de un doble clic en «Cobrar».
  - **Si vuelve sola** (la venta o un precio cambió mientras se cobraba), el título lo dice, «¿Cobrar $ 95.000? La venta
    cambió» o «… Cambió un precio», y la marca empieza en «Volver». Cada tecla vuelve a contar los 0,6 s, y lo que se estaba
    escribiendo en el buscador sigue ahí al cerrarla.
  - `[SI]` **Se puede apagar** en Configuración, «Confirmar antes de cobrar» («Muestra el total y cómo paga antes de
    cobrar.»). Viene prendida. Es de cada persona y la sigue a cualquier dispositivo; en un corte vale lo último que
    eligió. Apagada, «Cobrar» cobra en el momento, con las demás protecciones.
- **RF-VE-19** `[SI]` **Quién vendió:** cada venta guarda quién la cobró.
  - `[OK]` Sin internet, quien la cobró en ese momento (RF-SC-20). Con «Registrar igual», quien la hizo, no quien decide (RF-SC-16).
  - `[OK]` **De una en papel no se sabe quién vendió:** guarda quién la cargó, dice «Cargó Ana Pérez» y no cuenta como vendida por nadie.
  - `[OK]` Se ve en la ventana de la venta: «Vendió Ana Pérez», con el nombre de su cuenta de Google y nunca el correo (RF-US-28). Lo ve quien
    ve las ventas. Una cuenta quitada conserva su nombre en lo que vendió.
  - `[OK]` Las ventas de antes lo toman de Actividad, solo si ahí consta; las demás no dicen nada.
- **RF-VE-20** `[OK]` **Las ventas de cada uno:** solo en un día en que vendió más de una persona (sin contar lo anulado), Ventas del día dice en cada renglón quién
  vendió y ofrece «Todos los vendedores ▾». Al elegir a uno se ven sus ventas, y lo vendido, el efectivo, lo digital y lo que va a cuenta son
  los suyos; los filtros por medio de pago siguen valiendo. **La caja es siempre la de todo el local.** Otro día empieza con todos.

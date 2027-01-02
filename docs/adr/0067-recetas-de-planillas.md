# ADR-0067 — Recetas: cada planilla se lee con datos, no con código

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2027-01-02
- **Requerimientos relacionados:** RF-LP-01 a RF-LP-07, RF-LP-11, RF-LP-20 a RF-LP-24; RNF-20, RNF-22, RNF-23, RNF-30; ADR-0021, ADR-0025, ADR-0034,
  ADR-0048, ADR-0050

## Contexto
El local tiene más de 20 proveedores y cualquiera cambia su planilla cuando quiere. Con un lector programado por formato
(ADR-0025), una planilla desconocida esperaba que alguien lo escribiera y un despliegue. Un precio mal leído es peor que una fila sin
leer. Usa `suppliers.withList` y `products.total` (RNF-20).

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **Receta: datos que lee un motor propio** | Sin despliegue; el mismo resultado siempre; se prueba contra la planilla entera | El lenguaje tiene un límite: una planilla rara puede no entrar |
| Lector en código, generado por una IA | Lee cualquier cosa | Un despliegue por formato; código ajeno en el servidor |
| Ejecutar en el servidor el código que escriba la IA | Sin despliegue y sin límite | Ejecutar lo que pudo dictar una celda: inaceptable |
| Una IA lee cada planilla | Sin formatos | Cuesta cada vez, no da siempre lo mismo y no se puede comprobar |
| Elegir las columnas en una pantalla | Inmediato | Carga a mano (artículo 6) |

## Decisión
1. **La receta es un JSON, solo datos** (`src/backend/lists/recipe/recipeTypes.ts`): dónde está cada dato, por el título de su columna; qué filas
   son grupos, notas o no van; qué otra hoja se consulta (las ofertas). No hay código, fórmulas ni expresiones regulares: los
   patrones son textos con huecos («x {u:integer} un»).
   - `checkRecipe` la revisa antes de usarla, cada vez: forma, tamaños y nombres que existen. Sus errores dicen qué corregir.
   - El motor (`runRecipe`) no tiene efectos. Busca un patrón en un tiempo que crece con el texto, nunca de golpe, y abandona a los 10 s:
     una lista de 50.000 productos tarda poco más de uno.
   - **Lo dudoso no se lee:** «1.234» sin saber cómo escribe los decimales la lista, un precio en dólares sin su cotización, un texto
     en la columna del precio. La fila cuenta como no leída, con su motivo.
   - Un descuento no se resta: va como lo escribe la lista (RF-LP-13). El del proveedor se carga en el pedido.
2. **Nadie configura formatos** (RF-LP-02): la receta la escribe una IA, o viene con la aplicación; nunca una persona en una pantalla.
3. **Están en la base** (`list_recipe`), con todas sus versiones: la receta, la segunda (§6), lo que contestaron las personas, qué modelo la
   escribió y cuándo. Una sola por formato está en uso. Van en las copias.
   - Con la aplicación vienen las de **ERPA e IXNOVA** (`shippedRecipes.ts`), que entran al arrancar si su formato no tiene
     ninguna. **3GE viene sin receta a propósito**, para probar a mano el camino completo.
   - El identificador del formato es el mismo que tenía su lector: las respuestas del IVA siguen valiendo.
   - Una receta que esta versión no entiende no lee nada: la planilla espera.
4. **De quién es una planilla:** de la receta cuyas tablas tiene. Si dos proveedores escriben los mismos títulos, del que tiene esos productos en su
   lista vigente; si ni así se sabe, no se importa (CU-04).
5. **Un precio mal importado deja la aplicación inútil: ante la duda, la lista espera** y los precios vigentes siguen (RF-LP-20). Toda la lectura y
   todos los controles corren en un proceso aparte (`lists/apart/`), con su memoria y su tiempo. Los controles son estos siete y no más:

   | Control | Qué atrapa | Qué no |
   |---|---|---|
   | **1. Dos programas abren el archivo:** SheetJS y otro en Python, sin nada en común (punto 9). Se compara cada celda: su valor, el formato y la moneda de los números, las fechas, lo que dio cada fórmula, las celdas unidas, lo escondido y el orden de las hojas | Un error de la librería que abre la planilla; un valor que quedó debajo de una celda unida, que Excel no muestra | Un archivo que los dos entiendan mal del mismo modo; cómo se lee «1.234» en un .csv, que es regla nuestra (lo mira el control 4) |
   | **2. Dos recetas escritas por separado**, comparadas producto por producto: código, precio, IVA, bulto, unidad, oferta y descuento. ERPA, IXNOVA y 3GE usan su lector de antes como segunda lectura | Una columna equivocada, un bulto tomado por unidad, un producto que una no vio | Que las dos se equivoquen igual: por eso preguntamos (6) |
   | **3. Se rehace la planilla con lo que quedó guardado** (`seen/rebuild.ts`) y se compara, celda por celda, con la original como la ve una persona. Lo que no se rehace tiene que ser título, grupo, nota o algo que una persona dijo que no usamos | Lo que se leyó, calculó o guardó mal; una fila, columna u hoja sin leer; lo que el proveedor escondió | El significado: el precio sugerido tomado por costo se rehace perfecto |
   | **4. Moneda, IVA y códigos repetidos, en cada fila** | «U$S» aunque esté solo en el formato de la celda; un IVA que no es 0, 10,5, 21 ni 27; dos precios para un código; «1.234» sin otra celda que pruebe cómo escribe los decimales; un bulto que no se entiende; una fila con las celdas corridas; un precio en cero; lo que la planilla escribe con el precio y no es un peso conocido («DOL», «x 10 u»); un signo menos dibujado por el formato; cualquier texto suelto que no estaba en la lista anterior, todos en una sola pregunta | Un formato de dólares que muestra solo «$»: en Excel tampoco se ve |
   | **5. Contra la lista anterior** (`settle/changeCauses.ts`, `listCauses.ts`) | Cambios de más del 50 %, de a uno; productos que faltan (20 %, cinco seguidos o una marca entera); tramos corridos o multiplicados; precio y sugerido cambiados de lugar; casi todo movido en lo que suma un IVA; otra alícuota; otro bulto; un código con el nombre de otro producto o con otra medida; el mismo nombre con otro código, para no perder su stock; una oferta más cara que la lista, de menos de la mitad, lejos de la anterior o en la fila de otro producto, o que ya había terminado cuando salió la lista; un nombre que ahora dice «por metro» o «x docena»; una lista más vieja, también la que quedó esperando | La primera lista de un proveedor se compara solo consigo misma y con los otros proveedores: un precio que rompe la proporción que los demás guardan con otro importe de su fila, o muy lejos del mismo producto de otro |
   | **6. Preguntas al empleado**, sobre los productos donde más se notaría un error (una medida que no va con las de al lado, con bulto, con oferta, los dos precios más lejanos, otro IVA, el más caro y el más barato). Con un proveedor nuevo **siempre** se pregunta cuánto cuesta, si incluye IVA y si es por bulto. Lo que se contesta contra las dos lecturas se pregunta otra vez con otro producto; dicho dos veces, se rehace la receta | El significado, que ningún programa ve | Que la persona se equivoque dos veces igual. Dos respuestas distintas contra las lecturas no siguen: se rehace la receta |
   | **7. La fila en la ficha del producto, y «Está mal»** (RF-LP-23, RF-LP-24) | Lo que haya pasado todo lo anterior | — |

   - Cada causa es **una pregunta** con la fila a la vista; una respuesta resuelve todas las filas con esa causa y dice cuántas son. Las opciones son
     los valores de esa fila: **una respuesta nunca escribe un valor**, elige una celda o deja el producto con su precio de antes, «sin actualizar».
   - **Un dedo que se resbala no cambia un precio.** Un precio que salta se pregunta de cuánto a cuánto, con «Sí, vale» y «No: que siga con» el de antes. Solo se ofrecen, y se pueden
     señalar, las columnas que pueden ser un precio: nunca un código, un código de barras, un número de lista, el IVA, una cantidad ni una fecha (`settle/amountColumns.ts`). Una celda de
     una columna que no es la de los precios, o un precio más lejos del de antes, se pregunta otra vez con el motivo; dicha dos veces, vale. Una respuesta que encaja no pide nada más.
   - **Los textos sueltos** (membrete, grupos, notas: `settle/looseTexts.ts`) no se juzgan con una lista de palabras. Se guardan los de cada lista vigente, y uno nuevo se pregunta una vez; con
     otra fecha es el mismo. Una lista importada antes de guardarlos pregunta solo por los que parecen una condición («+10 %», «por docena»).
   - **Una respuesta vale para lo que se vio y nada más.** Con la receta solo queda que una columna, una hoja o una nota no hacen falta. Lo que se contestó de un producto
     vale para esas filas de esa planilla, y una diferencia entre las dos lecturas se pregunta cada vez.
   - **Una lista nunca reemplaza sola a otra más nueva.** Es vieja si se subió antes que la vigente, si su nombre dice un día anterior o si ya fue reemplazada; un día posterior en el nombre no la hace más nueva. El «sí» a una más vieja, y lo
     que se contestó comparando, valen solo contra la lista vigente en ese momento: si entra otra, se pregunta de nuevo. Se mira otra vez al guardar, en la misma transacción.
   - «Importar con el lector de antes» pasa por los mismos controles: las filas que no leyó, las columnas y hojas que no conoce y las celdas corridas se preguntan.
   - Con más de 10 causas no se hace un cuestionario: se dice que no entendemos el formato. No hay otra confirmación al final, y alcanza con una persona.
   - Los números están en `importRules.ts`. La planilla que **ya está vigente** no se vuelve a importar.
   - **La prueba** (`settle/mutations.test.ts`) rompe las muestras inventadas de 784 maneras, siempre las mismas, y las pasa por tres caminos. Con una lista anterior, y con el
     lector de antes, ninguna entra sin preguntar, salvo las que muestran los mismos precios. Las tres listas de verdad, sin tocar, no preguntan nada.
   - **Lo que no se distingue de un cambio verdadero:** un precio suelto cambiado menos de un 50 %, menos de tres precios corridos que se parecen, un aumento de una marca entera.
   - **Lo que no se ve en la primera lista** (145 de las 784, aparte de las preguntas de siempre): nombres o códigos corridos entre sí, un código o un bulto mal escrito, un producto sin
     nombre que toma el de su grupo, filas que faltan, y precios multiplicados o corridos donde no hay otro importe en la fila que lo delate. Las columnas cambiadas y el IVA sumado las ve
     quien contesta las preguntas de siempre. Lo demás es lo que dice la planilla: queda «Está mal» (7).
6. **Los tres lectores de antes ya no importan: son la segunda lectura** de sus proveedores (`readerList.ts`). El responsable dice cuándo borrarlos: se van
   `parsers/`, `parsers.ts`, `parserContract.ts` y `readerList.ts`, y esos proveedores necesitan su segunda receta (se rehace la receta).
7. **El camino de una planilla** (`lists/path/`, `sheet_path`): recibida → procesando → lo que la IA no pudo saber → de quién es → preguntas → importada. Lo que se mandan el
   servidor y las pantallas está en `src/shared/lists/sheetPathTypes.ts`.
   - Sobrevive a un reinicio y a la pantalla cerrada; cada paso se guarda y se avisa (`listSheetChanged`).
   - «No sé» deja la pregunta para cualquiera que importe listas, con el nombre de quien lo dijo y un número en el menú.
   - **Deshacer la última respuesta.** Una respuesta es un toque y la última importa: por eso, después de ella, el servidor espera 10 segundos antes de importar
     (`path/importWait.ts`). Hasta que se importa, quien la dio puede deshacerla, también mientras la IA rehace la receta, y vuelve la pregunta. Otra persona no: cambiaría lo que
     dijo un compañero sin que se entere. Si al terminar la espera ya no tiene el permiso, la pregunta queda para otra persona. «No sé» no se deshace, y las decisiones («importar la más vieja») sí. Se guarda cuándo termina la espera: con la pantalla cerrada o después
     de un reinicio, al cumplirse se lee la planilla otra vez y se importa o, si la lista vigente cambió, pregunta. Una lista que no pregunta nada no espera. Una ya importada no se deshace.
   - Contestar una pregunta que ya no está se rechaza. Cada respuesta queda en Actividad con lo que se preguntó.
   - En estas pantallas los precios se ven aunque el ojo esté cerrado: sin ellos no se puede contestar.
   - «Rehacer la receta» trabaja sobre una copia: la lista y la receta vigentes siguen hasta que la nueva lee todo sin dudas.
8. **La IA que escribe las recetas** tiene su propio modelo y su propia clave en Claves de servicios (`recipeModels.ts`), aparte de la que lee fotos, con los adaptadores
   de ADR-0034. Su gasto entra en el mismo tope mensual (RNF-23).
   - Escribe la receta y dice lo que no pudo saber: hasta tres preguntas con opciones de la planilla. El motor prueba la receta con la planilla entera y le devuelve lo que falló: 3
     intentos por receta y 14 respuestas por planilla.
   - **Qué se le manda**, armado en un solo lugar (`writer/writerAsk.ts`): algunas filas de la planilla con sus productos y precios de verdad, porque con valores inventados no podría saber
     qué columna es cuál; lo que contestaron las personas sobre ella, y lo que falló de la receta. **Nunca los contactos** (correos, teléfonos, webs, CUIT, direcciones, quién atiende): van
     cambiados, también si están como número, debajo de la tabla, en una columna propia o en lo que falló. Las hojas con otro nombre que los usuales van con su número, y del nombre del
     archivo solo salen las palabras de una lista. Nada de usuarios, clientes, ventas ni stock. Solo las columnas que lee una receta van como están (`writer/aiColumns.ts`);
     de cualquier otra van el título y la forma de sus celdas («Xxxxx Xxxx»). No se reconoce un nombre suelto en la descripción de un producto, ni uno escrito en minúscula en una respuesta.
   - Lo que dice una celda no le da órdenes a nadie: aunque convenza a la IA, su respuesta solo puede ser una receta, que pasa los mismos controles.
   - Una planilla sin títulos no se adivina: la IA dice que no puede. Nombrar columnas por su lugar sin un encabezado haría que esa receta
     reconociera cualquier planilla.
   - **Sin su clave**, la planilla espera y dice quién la carga. Si un lector de antes conoce el formato, se puede elegir «Importar con el lector de antes», con las mismas preguntas.
   - Las instrucciones (`writer/recipeGuide.ts`) **no se probaron con un modelo de verdad**: `pnpm try:recipe` lo hace con la clave del responsable y una planilla suya, sin importar nada.
9. **El segundo programa** (`lists/otherReader/readSheet.py`): openpyxl para .xlsx, xlrd para .xls y el módulo csv de Python. Solo dice qué hay en cada celda.
   - Corre en el mismo contenedor, en un proceso por planilla: sin variables de entorno, con tope de memoria, de tiempo y de respuesta, y nunca junto al primero. El archivo le
     llega por la entrada. No puede abrir otros archivos, conexiones ni programas; en la imagen, Python ni trae con qué conectarse.
   - **Nunca alcanza con un programa solo.** Si difieren en algo que la lista usa, o si el segundo no pudo (falta Python, se pasó de un tope, no abre el archivo), la planilla
     queda en «no se pudo leer», dice dónde o por qué, y «Probar otra vez» la lee de nuevo. Si faltaba Python, al arrancar se prueba sola. Lo que difiere en una
     columna que nadie usa o en una hoja que una persona dijo que no hace falta no frena nada.
   - **Lo que abre uno solo espera:** un .ods o un .xlsb con otro nombre y una página web guardada como planilla (los abre SheetJS, Python no), y un Excel mal escrito que openpyxl
     rechaza. Se pide guardarlo de nuevo como .xlsx. Con contraseña no lo abre ninguno: se rechaza al subirlo.
   - Suma entre 0,3 y 0,5 s por planilla real, y unos 4 s con 50.000 productos. Contestar una pregunta no lo repite: lo leído se guarda 5 minutos.
   - Las librerías van con versión y hash (`requirements.txt`); Python sale de su imagen oficial, fijada por su digest. La imagen pasa de 210 a 232 MB (medida en x86-64; tope: 250).
   - **La prueba** (`otherReader/readerMutations.test.ts`): 540 diferencias hechas a propósito en celdas que la lista usa, y las 540 la frenan.

## Justificación
- **Seguridad:** lo que diga una celda, o lo que la IA escriba por ella, solo puede ser una receta: a lo sumo lee mal, y las dudas lo frenan.
- **Agentes:** un formato nuevo no toca el código.
- **Costo:** la IA trabaja una vez por formato, no en cada importación.

## Lo que se pierde
- La imagen trae un intérprete más: después de una intrusión, hay más con qué trabajar (ADR-0043 §1). Va sin conexiones, sin pip y sin cómo iniciar otros programas.
- Lo que el lenguaje no dice queda sin leer: una lista sin encabezado, un dato que depende de un color.
- Se pregunta de más cuando un proveedor saca muchos productos o sube mucho de golpe: es a propósito.
- Importar tarda más: cada respuesta vuelve a leer la planilla entera (un segundo y medio con 4.000 productos).

## Se revisa si
Más de una de cada cinco planillas nuevas no se puede leer con una receta, o las preguntas de §5 se contestan casi siempre de la misma manera.

# VP — Ver las planillas dentro de Ferrebress

Ampliación pedida por el responsable: además del buscador, el empleado puede **ver la planilla del proveedor y buscar en
ella como en Excel**, sin tener Excel y sin salir de la aplicación. Caso de uso:
[CU-27](../casos-de-uso/CU-27-ver-planillas.md). Mediciones, opciones técnicas, seguridad, pruebas y tamaño:
[analisis/ver-planillas.md](../analisis/ver-planillas.md). Diseño: [ADR-0059](../adr/0059-ver-planillas.md).

**Tipos:** `[SI]` es lo que pidió, acordó o aprobó con las capturas el responsable. `[OK]` es un detalle resuelto con la
opción más simple.

**Diferencia con Productos (P-02):** Productos muestra **nuestros** productos, de todos los proveedores, con el precio de
venta. Esto muestra **el papel del proveedor**: sus columnas, su orden, sus notas y sus precios.

## Abrir

- **RF-VP-01** `[SI]` En Planillas, **tocar el nombre de la planilla** (el proveedor o el archivo) la abre en su propia
  pantalla, en la computadora y en el celular; con el teclado, Enter en su renglón. Tocar el resto del renglón no la abre.
- **RF-VP-02** `[SI]` **Solo se mira:** nada se escribe en la planilla ni en el archivo guardado.
- **RF-VP-03** `[SI]` **Solo la última planilla de cada proveedor** (RF-LP-18).
- **RF-VP-04** `[SI]` También se puede ver una planilla **pendiente**, la que ningún lector reconoce. `[OK]` Y una **rechazada**, la que
  reconocen dos.
- **RF-VP-05** `[SI]` **Un permiso propio, «Ver las planillas» (`lists.view`),** porque muestran lo que nos cobra el
  proveedor (RF-LP-17). Deja abrirlas y buscar en ellas; no deja importar, descartar ni pedir un lector.
  `[OK]` Tampoco **descargar**: el archivo queda en la computadora o en el celular después de «Salir», y desde ahí se manda
  a cualquiera. Descargar sigue siendo de «Listas de precios» (`lists.import`), que **necesita** «Ver las planillas».
- **RF-VP-30** `[SI]` **Nadie pierde nada al actualizar:** todo rol que ya tiene «Listas de precios» recibe «Ver las
  planillas». Ningún otro rol la recibe solo.
- **RF-VP-31** `[SI]` **Con «Ver las planillas» solo, Planillas muestra las listas, que se abren:** sin zona de importar, sin
  «Descargar», sin la última importación ni las anteriores, y sin la pestaña Historial. `[OK]` El servidor tampoco se lo
  manda.
- **RF-VP-06** `[OK]` La lista vigente cuyo archivo falta después de restaurar una copia (RF-CF-07) no se abre: su
  nombre es texto común, y tampoco tiene «Descargar».

## Cómo se ve

- **RF-VP-07** `[SI]` **Tal como la mandó el proveedor:** sus hojas, sus columnas y sus filas, en su orden. **No se
  interpreta nada y no hay código por proveedor:** sirve igual para cualquier formato (.xlsx, .xls, .csv).
- **RF-VP-08** `[OK]` **Lo que Ferrebress agrega** cuando un lector reconoció la planilla es poco: qué fila es el
  encabezado y qué producto es cada fila. Sin eso, la planilla se ve y se busca igual.
- **RF-VP-09** `[SI]` **El encabezado queda fijo** al bajar. Las filas de arriba (membrete, notas) se ven antes y pasan.
  `[OK]` Si no se sabe cuál es el encabezado, quedan fijas las letras de las columnas (A, B, C), como en Excel.
  Pasa también si tiene más de 50 filas arriba.
- **RF-VP-10** `[OK]` En la computadora se ven los números de fila del archivo, para poder decirle a alguien «mirá la 812».
  En el celular están al tocar la fila.
- **RF-VP-11** `[SI]` **Se dice siempre que son los precios del proveedor, no los de venta:** arriba, a la vista en las dos
  pantallas, y otra vez al lado de los precios de la fila.
- **RF-VP-12** `[SI]` **Solo dentro de la planilla** se puede correr de costado; el resto de la pantalla, no. En
  el celular el nombre del producto queda fijo a la izquierda, y se abre ahí: el precio, que viene al lado, se ve sin
  tocar nada.
- **RF-VP-13** `[SI]` Colores, imágenes, letra y celdas combinadas se pueden ver más simples que en Excel. `[OK]` Qué se
  ve distinto, en «Qué se pierde».
- **RF-VP-14** `[OK]` Los números y las fechas se ven **con el formato del archivo, escritos como acá** (1.234,50 y
  25/11/2026). Una fórmula muestra el último resultado guardado. Lo que el proveedor ocultó (filas, columnas, hojas) no
  se ve, como en Excel, y la pantalla dice cuántas filas y columnas son.
- **RF-VP-15** `[OK]` **El ojito** tapa los precios de la planilla: todo número y toda celda con «$», «%» u otra moneda («€», «USD», «45 dólares») o con miles y centavos, aunque diga
  algo más, también en los
  datos de la fila. No adivina cuál es un precio: ante la duda, tapa. Los códigos escritos como texto quedan.
  Al buscar con el ojito cerrado, los precios no se resaltan: mostraría dónde están los números buscados.

## Buscar

- **RF-VP-16** `[SI]` **Como en Excel:** se escribe, se marcan las coincidencias y se va de una a la otra («3 de 12»,
  anterior y siguiente).
- **RF-VP-17** `[SI]` **«Ver solo esas filas»** deja a la vista únicamente las que coinciden.
- **RF-VP-18** `[OK]` Se busca en todas las columnas a la vez, con una o varias palabras, sin importar mayúsculas ni
  acentos: «silicona blanca» encuentra la fila que tiene las dos. Un precio se encuentra con y sin el punto de los miles.
- **RF-VP-19** `[OK]` Cada hoja dice cuántas filas coinciden. Si no hay ninguna en la que está abierta, ofrece ir a la que
  sí tiene.
- **RF-VP-20** `[OK]` Se busca en el dispositivo: escribir no gasta datos ni espera al servidor.

## La fila

- **RF-VP-21** `[SI]` **Tocar una fila abre el producto con nuestro precio de venta y nuestro stock.** `[OK]` Debajo, la
  fila completa con el nombre de cada columna: ahí se leen los textos largos.
- **RF-VP-22** `[OK]` El precio y el stock son los de ese momento, no los del día de la planilla.
- **RF-VP-23** `[OK]` Desde ahí se agrega a la venta o se abre la ficha, con los permisos de siempre. Sin permiso para ver
  productos se ve solo la fila.
- **RF-VP-24** `[OK]` Una fila que no es un producto (una nota, un «consultar precio») se ve gris y al tocarla lo dice.
- **RF-VP-25** `[OK]` En una planilla con dos productos en la misma fila se abre el que se tocó. `[SI]` Un
  botón **«Ver el otro producto de la fila»** lleva al otro.

## Teclado y cuidado de los datos

- **RF-VP-26** `[SI]` **Se usa entera con el teclado.** `[OK]` Ctrl + F lleva al buscador de la pantalla (el del navegador
  solo ve las filas dibujadas); Enter, la siguiente; Mayúsculas + Enter, la anterior; ↓ entra a la planilla; Enter en una
  fila la abre; Esc vuelve.
- **RF-VP-27** `[OK]` **Nada queda guardado en el dispositivo:** la planilla vive en la memoria de la pantalla.
- **RF-VP-28** `[OK]` **Verla no deja rastro en Actividad** (RF-AU-03: ninguna lectura se registra).
- **RF-VP-29** `[OK]` Una planilla que no se puede leer dice «No se pudo abrir la planilla» y, a quien puede, le
  ofrece «Descargar». Pasa también con una que tiene algo escrito más allá de la columna 200, aunque se haya podido
  importar, y con una página web
  (así exportan algunos programas, con nombre de planilla) que esconde algo: no se puede saber qué. Las demás se ven.

## Qué se pierde
Colores y negritas · imágenes y logos · gráficos · comentarios de las celdas · enlaces (quedan como texto) · los filtros
del archivo · el dato de una celda combinada a lo alto queda solo en su primera fila · dos columnas con el mismo ancho
que en Excel pueden cortar un texto largo (se lee entero al tocar la fila). Para eso está «Descargar».

## Fuera del alcance
Cambiar celdas · ordenar por una columna · filtros por columna · comparar dos planillas (para eso está el Historial) ·
abrirla en Google Sheets.

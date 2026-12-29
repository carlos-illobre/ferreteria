# ADR-0059 — Ver las planillas: las celdas como texto, sin interpretar

- **Estado:** Aceptado (diseño)
- **Fecha:** 2026-12-28
- **Requerimientos relacionados:** RF-VP-01 a RF-VP-31, CU-27; RF-LP-17, RF-LP-18, RF-AU-03, RF-US-16; RNF-06, RNF-12,
  RNF-13, RNF-20, RNF-29, RNF-30; ADR-0006, ADR-0022, ADR-0025, ADR-0029, ADR-0043, ADR-0046, ADR-0047, ADR-0058

## Contexto
El responsable quiere que el empleado vea la planilla del proveedor y busque en ella como en Excel, sin Excel. **Cada
planilla es distinta** y las nuevas también lo serán. El servidor guarda la última de cada proveedor y las pendientes, y ya
lee .xlsx, .xls y .csv en un proceso aparte con topes (ADR-0025, ADR-0043 §5). Mediciones en
[analisis/ver-planillas.md](../analisis/ver-planillas.md).

## Alternativas consideradas

| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Qué recibe el dispositivo | **Las celdas como texto, en JSON** | 32 a 103 KB en las muestras reales; el archivo hostil no llega al navegador; se busca sin red | Sin colores ni imágenes |
| | El archivo, leído en el navegador | El servidor no trabaja | 86 KB más de librería, por lo menos; el archivo hostil se abre en la sesión |
| | HTML armado por el servidor | Podría traer colores | Una celda puede traer código |
| | Por partes, buscando en el servidor | Menos memoria | Un viaje por letra |
| | Google Sheets | Una planilla completa | Los precios salen a otra empresa; pide cuenta; no abre nuestro producto |
| Cuándo se lee | **Cada vez que se abre** | Nada que guardar, copiar ni borrar; una mejora vale para las ya guardadas | Medio segundo en las reales; unos 9 s con 50.000 filas |
| | Al importar, guardando el resultado | Abre al instante | Otro archivo por planilla; las ya guardadas no lo tienen |
| Fila y producto | **Por el código, al abrir** | Sin tocar lectores ni base; une también las otras hojas | No une un código que no esté escrito en la planilla |
| | El lector dice la fila | Exacto | Cambia el contrato y todos los lectores |
| Dibujar | **Propio, solo las filas a la vista** | Unas 200 líneas; las piezas y el teclado de hoy | Renglones de alto fijo |
| | Una librería de grillas | Más funciones | Pesa y no tiene nuestro aspecto |
| | Todas las filas | Lo más simple | 50.000 por 15 columnas traban la página |
| Permiso | **`lists.view`, que `lists.import` necesita** | Cada pedido declara uno solo; Roles ya sabe mostrarlo; quien tenía el segundo recibe el primero sin migrar | — |
| | `lists.import` también abre lo de ver | Un permiso suelto | Cada pedido y cada pantalla declaran dos |

## Decisión

### 1. El servidor lee, y no interpreta
- **Ningún código por proveedor.** Una lectura para ver, al lado de la de importar, con el mismo proceso aparte, la misma
  fila de espera (una por vez) y los mismos topes. La de importar no cambia.
- **Todo el trabajo se hace en el proceso aparte,** también escribir cada celda, bajo su tope de tiempo y de memoria. El
  servidor solo pasa lo que recibe.
- Devuelve, por hoja: su nombre, el ancho de cada columna y sus filas, de la primera escrita a la última. Cada fila lleva
  su número en el archivo, sus celdas **como texto** y cuáles son números.
- Se recorren solo las celdas que existen, no el rango que la hoja dice ocupar. De las filas vacías entre dos escritas van
  las tres últimas; el número de la siguiente dice cuántas eran.

### 2. Cómo se escribe cada celda
- **Número:** con el formato del archivo, y el punto y la coma como acá. **Fecha:** día/mes/año, siempre con
  números. **Fórmula:** su último resultado guardado; nunca se calcula.
- **.csv:** todo como está escrito. No se deja que la librería adivine: lee «1.234,50» como 1,2345.
- **Oculto:** las filas, columnas y hojas que el proveedor ocultó no viajan, tampoco las que dejó sin alto o sin
  ancho; va cuántas filas y columnas son.
- **Combinadas:** el texto va en la primera celda.

### 3. El pedido
- `GET /api/lists/sheetView/:id`, con el id de `supplier_sheet`, nunca un nombre de archivo. Pide `lists.view`.
- Es una lectura: no deja entrada en Actividad (RF-AU-03) y no se guarda en el navegador (`no-store`).
- Dos pedidos de la misma planilla a la vez comparten la lectura.
- 404 si ya no está; 422 si no se puede leer o pasa los topes.

### 4. Lo que Ferrebress sabe y agrega
- **El producto de cada fila:** una celda cuyo valor es el código de un producto de ese proveedor. Se compara el valor y no
  cómo se ve. Con varios en una fila, cada uno lleva desde qué columna hasta cuál llega su bloque.
- **El encabezado:** la fila de solo textos más ancha arriba del primer producto. **La columna del nombre:** la de textos más
  largos entre las filas de productos, si hay un solo bloque.
- Sin productos no se agrega nada, y la pantalla muestra las letras de las columnas.
- El servidor manda el id del producto. El precio y el stock salen del catálogo del dispositivo (ADR-0029).

### 5. La pantalla
- En `features/lists`, con su ruta `/lists/sheet/:id`, que baja aparte. Solo están en la página las filas a la vista, y
  como mucho 50 arriba del encabezado; con más, el encabezado no se da por conocido.
- **Pendiente:** cada fila dibuja todas sus columnas, también las que no se ven. Con 200 columnas, que es el tope, un celular
  lento se nota al bajar; las listas reales tienen menos de 20. Dibujar solo las que se ven choca con la columna fija del
  nombre y con los textos que pasan sobre las celdas vacías.
- Se busca en memoria sobre el texto sin acentos ni mayúsculas. Nada se escribe en el dispositivo.
- La planilla usa sus propias teclas (`data-own-keys`, ADR-0058): las filas que no están en la página no se pueden marcar.
- Las celdas se dibujan como texto, sin las marcas que dan vuelta su dirección.

### 6. Topes
- Los mismos de importar (ADR-0043 §5), en `securityLimits`: hojas, filas, celdas y letras, **sumadas todas las hojas**, y
  contadas antes de contestarle al servidor. Pasar uno es una planilla que no se puede ver.
- Dos propios: columnas por hoja, que también es una planilla que no se puede ver, y letras por celda, que se corta. De
  una fila se reconocen como mucho diez productos.
- **Una cuenta espera como mucho tres planillas a la vez,** entre ver, importar y pedir un lector: se leen de a una. La
  siguiente contesta 429.

### 7. El permiso
- `lists.view`, «Ver las planillas»: la lista de Planillas y abrir cada una. `lists.import` lo **necesita** (RF-US-16) y
  conserva importar, descargar y el historial.
- **Descargar no está en `lists.view`:** el archivo queda en el dispositivo después de «Salir» y trae lo oculto.
- A quien solo mira, `GET /api/lists/lists` no le manda la dirección del archivo, las importaciones ni la pregunta del IVA.
- **Sin migración:** lo que un permiso necesita se suma al leer los roles (ADR-0047 §2). Cada rol con `lists.import` ya
  tiene `lists.view` al desplegar, y ningún otro la recibe.

## Justificación
- **Seguridad:** el archivo de otro se abre solo en el proceso aparte; al navegador llega texto. Mirar no da poder sobre los
  precios.
- **Datos y batería:** unos 100 KB por planilla, y ninguno por letra.
- **Agentes:** un lector nuevo no necesita nada para que su planilla se vea y se una.
- **KISS:** ni tabla, ni migración, ni archivo guardado, ni librería nueva.

## Lo que se pierde
- Colores, letra, imágenes, comentarios y enlaces. Para eso está «Descargar».
- El Ctrl + F del navegador no sirve sobre filas que no están dibujadas: la pantalla lo reemplaza por su buscador.
- Abrir una planilla enorme hace esperar a quien importa en ese momento.
- Un código que el lector arma y no está escrito en la planilla no une su fila: lo detecta la prueba de cada lector.

## Se revisa si
Abrir una planilla real pasa de 2 s (guardar la primera lectura), o la búsqueda en el celular del local pasa de 0,1 s
(preparar el texto al abrir).

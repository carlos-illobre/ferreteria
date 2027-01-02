# Ver las planillas: análisis

Sostiene los requisitos de [ver-planillas.md](../requerimientos/ver-planillas.md) y
[CU-27](../casos-de-uso/CU-27-ver-planillas.md). Las decisiones técnicas están en
[ADR-0059](../adr/0059-ver-planillas.md); acá quedan las mediciones y lo probado.

## 1. Cómo está hoy
- Se guarda el archivo de la última planilla de cada proveedor y el de cada pendiente. Se bajan con «Descargar»
  (RF-LP-18); para verlos hace falta Excel o algo parecido.
- El servidor ya sabe leer .xlsx, .xls y .csv, en un proceso aparte con tope de memoria y de tiempo (ADR-0025, ADR-0043
  §5). Le da a cada lector las celdas como datos: sin el formato de los números, sin lo oculto y sin los anchos.
- El catálogo, con precio y stock, ya está en el dispositivo (ADR-0029).

## 2. La idea central: no interpretar
La pantalla dibuja las celdas donde el archivo las tiene, como una planilla de cálculo. **No hay código por proveedor.**
Por eso sirve para los formatos de hoy, los que vengan y los que ningún lector reconoce.

El lector del proveedor suma dos cosas, y ninguna hace falta para ver:

| Dato | Cómo se sabe | Si no se sabe |
|---|---|---|
| Qué producto es cada fila | El código del producto está escrito en una celda de la fila (§5) | La fila se ve y al tocarla muestra solo lo que dice |
| Qué fila es el encabezado | La fila de solo textos más ancha que está arriba del primer producto | Quedan fijas las letras A, B, C |

La columna del nombre, que en el celular queda fija, es la de textos más largos entre las filas de productos. Con dos
productos por fila no hay una sola, y no se fija ninguna.

## 3. Medido
En la máquina de desarrollo, compartida y cargada. Los tiempos son de lectura, sin arrancar el proceso aparte. Las listas de los
proveedores se midieron enteras; no están en el repositorio, que solo tiene muestras inventadas más cortas.

| Planilla | Archivo | Filas | Leerla | Lo que viaja, comprimido |
|---|---|---|---|---|
| Lista de 3GE | 91 KB | 2.255 | 0,2 s | 45 KB |
| Lista de ERPA | 87 KB | 730 | 0,1 s | 32 KB |
| Lista de IXNOVA, tres hojas | 348 KB | 4.499 | 0,35 s | 103 KB |
| Inventada, 15 columnas | 1,6 MB | 7.000 | 1,0 s | 310 KB |
| Inventada, 15 columnas | 11,7 MB | 50.000 | 7,6 s (8,7 s con el tope de 256 MB de hoy) | 2,2 MB |

En la pantalla, con el prototipo:

| | 7.000 filas | 50.000 filas |
|---|---|---|
| Memoria de la página | 13 MB | 81 MB |
| Saltar a cualquier parte de la planilla | 0,08 s | 0,07 s |
| Primera letra de la búsqueda (prepara el texto) | 0,2 s | 0,35 s |
| Las letras siguientes | 0,1 s | 0,1 s |

Con el procesador cuatro veces más lento, como un celular modesto, la primera letra tardó 0,8 s y las siguientes hasta
0,4 s. Pasa la meta de 0,1 s (`time.search`): si en el celular real se nota, el texto se prepara al abrir.

**Primera carga:** 86,6 KB de 100, contra 86,5 de hoy. La pantalla baja aparte, unos 9 KB, solo cuando se la usa.

## 4. Opciones

| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Qué recibe el dispositivo | **Las celdas como texto, en JSON, armadas por el servidor** | Liviano; el archivo hostil nunca llega al navegador; se busca sin red | Se pierden colores e imágenes |
| | El archivo, leído en el navegador | El servidor no trabaja | Entre 90 y 150 KB más de librería en el celular; el archivo hostil se abre en la sesión de la persona |
| | HTML armado por el servidor | Podría traer colores | Una celda puede traer código: hay que limpiarlo, y un error ahí es grave |
| | Por partes, buscando en el servidor | Menos memoria | Un viaje por letra; no sirve sin señal |
| | Abrirla en Google Sheets | Es una planilla completa | Los precios del proveedor salen a otra empresa; hace falta cuenta; no abre nuestro producto |
| Cuándo se lee | **Cada vez que se abre** | Nada nuevo que guardar, copiar ni borrar; una lectura mejorada vale para las ya guardadas | Medio segundo por apertura en las reales, unos 9 s en la de 50.000 filas |
| | Al importar, y se guarda el resultado | Abre al instante | Otro archivo por planilla; las ya guardadas y las restauradas de una copia no lo tienen |
| | La primera vez, y se guarda | Abre rápido desde la segunda | Hay que saber cuándo vence y borrarlo con su planilla |
| Cómo se une una fila con su producto | **Por el código, al abrir** | Sin tocar los lectores ni la base; une también las otras hojas | Un lector que arme un código que no está escrito en la planilla no une (lo detecta una prueba) |
| | El lector dice el número de fila | Exacto | Cambia el contrato y todos los lectores; no une las otras hojas |
| | Una tabla fila–producto | Rápido | Miles de filas por importación para algo que se calcula solo |
| Cómo se dibuja | **Propio: solo las filas a la vista, de alto fijo** | Unas 200 líneas; usa las piezas y el teclado de hoy | Un texto largo se corta: se lee entero al tocar la fila |
| | Una librería de grillas | Más funciones | De decenas a cientos de KB y otro aspecto, para mirar y buscar |
| | Todas las filas en la página | Lo más simple; el Ctrl + F del navegador anda | 50.000 filas por 15 columnas la traban |

**«Cada vez que se abre» se revisa si** abrir una planilla real pasa de 2 s: ahí conviene guardar la primera lectura.

## 5. Unir la fila con el producto
Medido con las listas de los tres proveedores: los **7.005 productos** tienen su código en una sola fila, ninguno está repetido y ninguna
fila une con un producto equivocado. Además quedan unidas 285 de las 310 filas de «Cambios de precios» y 54 de las 62 de
«Ofertas vigentes»; las demás son títulos y resúmenes.

- Se compara el valor de la celda, no cómo se ve: un código guardado como número se muestra con puntos.
- Se busca entre los productos **de ese proveedor**. Un código repetido en la planilla une todas sus filas.
- Con dos productos en una fila, cada uno ocupa las columnas de su bloque; los separa una columna vacía o un encabezado
  que se repite. Si no se puede saber, la fila muestra los dos para elegir.
- Manda el servidor solo el id. El precio y el stock salen del catálogo del dispositivo.

## 6. Leer fiel: lo que hay que cuidar
Probado con archivos inventados en .xlsx, .xls y .csv.

| Caso | Qué pasa si no se cuida | Qué se hace |
|---|---|---|
| Números | La librería los escribe a la manera de Estados Unidos: «1,234.50» | Se dan vuelta el punto y la coma, solo en celdas de número |
| Fechas | «m/d/aa», y los meses en inglés («Dec») | Día/mes/año, siempre con números |
| Número sin formato | Viene como está: «7250,4183» | Se muestra así, como en Excel |
| Fórmulas | — | El último resultado guardado. Si el programa que la hizo no lo guardó, celda vacía |
| **.csv** | **La librería adivina y se equivoca:** «1.234,50» pasa a 1,2345; «0012» a 12; «1/9/2026» al 9 de enero | Todo como texto, tal como está escrito |
| Celdas combinadas | — | El texto sigue sobre las celdas vacías de la derecha, como en Excel. A lo alto queda en la primera fila |
| Ancho de las columnas | — | El del archivo, con un mínimo y un máximo; si no lo trae, según el contenido |
| Filas, columnas y hojas ocultas | Se verían | No viajan al dispositivo; se dice cuántas filas y columnas son. En .xls falta confirmar que la librería informe las filas ocultas |
| Hoja que dice ocupar un millón de filas | Recorrerla entera traba el proceso | Se recorren solo las celdas que existen |

**Encontrado de paso:** la lectura que usan los importadores tenía ese mismo problema con los .csv. Los
tres lectores esperan una planilla de Excel, pero el de ERPA acepta cualquiera que tenga sus encabezados: una de ellos
guardada como .csv o como página web habría entrado con los precios mal. Ya lee los números con una regla propia (ADR-0025,
decisión 2).

**También:** la librería elegía con qué signo se separan las columnas de un .csv contando los del comienzo, y con muchas
comas en las descripciones cortaba mal un archivo con punto y coma, que es como lo guarda Excel en español. Ahora decide
el archivo entero, al importar y al ver (ADR-0025, decisión 2).

**Límite conocido (SEP-1b):** el separador se puede elegir mal si **todas** las descripciones tienen, sin comillas y la
misma cantidad de veces, otro de los signos. No carga ningún precio equivocado: las columnas salen mal cortadas y ningún
lector reconoce el encabezado, así que la planilla queda pendiente. Excel no guarda así un archivo separado por comas: pone
comillas. Casos probados:

| Una fila del archivo | Separa con | Se elige |
|---|---|---|
| `A8;Caño,negro,chico,fino;8,50`, sin encabezado y con tres comas pegadas en todas | `;` | `,` |
| `A8, Caño; negro, 8.5`, con un espacio después de cada coma | `,` | `;` |
| `A8,Caño; negro; 6 m,8.5`, sin encabezado | `,` | `;` |
| `800,28,38,Caño; negro`, con números seguidos | `,` | `;` |

## 7. Permisos
Con una sola llave, `lists.import`, quien puede ver las listas también puede **importar** y cambiar así los precios de
todos. El responsable aprobó una aparte:

| Id | Nombre | Qué deja hacer | Necesita |
|---|---|---|---|
| `lists.view` (nuevo) | Ver las planillas | Abrir la última planilla de cada proveedor y buscar en ella | — |
| `lists.import` | Listas de precios | Importar y descargar planillas, y ver el historial de precios | `lists.view` |

- **Descargar queda en `lists.import`.** Lo que se ve en la pantalla desaparece al salir; un archivo bajado queda en el
  dispositivo y se puede mandar a cualquiera, y trae además lo que el proveedor ocultó. En contra: el empleado que quiera el
  archivo se lo pide a otro.
- **`lists.import` necesita `lists.view`** en lugar de repetir su alcance: es la regla que Roles ya sabe mostrar (RF-US-16),
  y cada pedido declara un solo permiso.
- **No hace falta migrar:** lo que un permiso necesita se suma al leer los roles (ADR-0047 §2). Al desplegar, cada rol con
  `lists.import` ya tiene `lists.view`, y ninguno más.
- **Ver nuestro precio y stock** pide un permiso del catálogo (`products.view`, `sell.charge`…), que ninguno de los dos da:
  sin él, la fila muestra solo lo del proveedor. Quien vende ya lo tiene.

## 8. Seguridad

| Riesgo | Cómo se evita |
|---|---|
| Archivo hostil: un zip que se infla, uno que cuelga o llena la memoria | La lectura de hoy: proceso aparte, sin secretos a mano, 256 MB y 30 s, de a una por vez. Pasa cada vez que se abre, no solo al importar |
| Abrir muchas veces para cargar el servidor | Dos pedidos de la misma planilla comparten la lectura; las demás hacen fila, y cada cuenta espera como mucho tres. Una lectura larga hace esperar a una importación |
| Código en una celda (`<img onerror=…>`) | Las celdas son texto y se dibujan como texto, nunca como HTML. Una prueba abre una planilla con eso |
| Texto que se da vuelta para engañar | `ForeignText`, la pieza que ya se usa con textos de otros |
| Fórmulas (`=HYPERLINK(…)`) | No se calculan ni se siguen: viaja el resultado como texto. No hay enlaces que se toquen |
| Una respuesta enorme | Topes de hojas, filas, celdas y letras de todo el archivo, contados en el proceso aparte antes de contestar; lo que pasa dice «No se pudo abrir» |
| Pedir la planilla de otro archivo | Se pide por el id de la planilla, nunca por un nombre de archivo; el permiso se controla en cada pedido |
| Precios a la vista de un cliente | El ojito los tapa (RF-VP-15) |
| Queda en una computadora compartida | `no-store`, sin guardar en el dispositivo, y se va con «Salir» |

**Datos de personas:** la planilla puede traer el contacto del proveedor. Lo ve quien ya puede descargarla. Nada sale de
Ferrebress.

**Actividad:** no registra nada, porque ninguna lectura se registra (RF-AU-03).

## 9. Cómo se prueba
**Planillas inventadas, una por forma,** armadas por la prueba: encabezado en la fila 1 · membrete y notas antes ·
secciones en el medio · dos bloques al lado · varias hojas distintas · una hoja vacía · la tabla empieza en la columna B ·
celdas combinadas · fórmulas con y sin resultado · fechas, porcentajes y pesos · filas, columnas y hojas ocultas · códigos
con ceros adelante y códigos como número · .xls viejo · .csv con punto y coma, con acentos de Windows y con precios con
coma · textos larguísimos · HTML y fórmulas en las celdas · una hoja que dice ocupar un millón de filas.

- **Las tres muestras inventadas de los lectores:** cada producto que lee su lector queda unido a su fila. La misma prueba corre con cada
  lector nuevo y falla si une menos del 95 %.
- **Recorridos:** buscar, pasar de una a otra, ver solo esas, abrir el producto, volver con la búsqueda puesta; entero con
  el teclado; en el celular; sin permiso; pendiente; archivo que falta.
- **Visuales:** las pantallas aprobadas, en los dos modos.
- **Tamaño y velocidad:** 50.000 filas dentro del tope del servidor, y la búsqueda en el celular del local.

## 10. Tamaño
Siete tarjetas y su auditoría de seguridad, en el [plan](../plan/construccion.md#ampliación-ver-las-planillas).

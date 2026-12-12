# Lo aprendido: cada pauta con su porqué

Errores que ya se cometieron armando maquetas en este estilo. Leelas antes de entregar.

## Color

**La letra sobre la acción turquesa es oscura.**
Con letra blanca, el turquesa `#1FC7D4` da 2.1:1, y el botón más importante de la pantalla es
el que peor se lee. Con `--ink` da 7.8:1. Lo mismo pasa con casi todo color vivo y claro
(amarillo 1.6:1, verde brote 2.1:1, naranja 2.7:1). Por eso cada paleta define `--on-action`
y se mide también sobre `--action-strong` (el botón apretado).

**Ningún color fijo: todo sale de las variables.**
Un `#FFFFFF` escrito en una pantalla queda bien en claro y se vuelve una mancha blanca en el
oscuro; un violeta fijo no cambia con la paleta y delata que la pantalla «es de otra». Si hace
falta un color que no existe, se agrega como variable en `tokens.css` y en todas las paletas,
claro y oscuro. Las dos excepciones son blancas a propósito y también son variables:
`--knob` (el redondel del interruptor) y `--on-signal` (la letra sobre una señal llena).

**Los colores con significado son siempre los mismos.**
Si el efectivo es verde en la caja, es el mismo verde en el resumen, en el historial y en todas
las paletas. La persona aprende el color y lo usa para leer rápido; si cambia, lo desaprende.

**Una sola acción fuerte por pantalla.**
Si dos botones tienen el color de la acción, ninguno es la acción. El segundo va `.btn-soft`.

**El secundario y el apagado también se miden, contra todo lo que tienen detrás.**
Un `--text-2` lindo pero claro (4.1:1 sobre el fondo) se pierde con luz de día. En Lavanda se
oscureció a `#6E629F`: 4.9:1 sobre el fondo, 5.4:1 sobre la tarjeta y 4.5:1 sobre un campo
(`#6F63A0` llegaba a la tarjeta y al fondo, pero sobre un campo daba 4.46:1). Lo mismo con el
apagado (`--text-3`): con 3:1 «porque es de apoyo», un marcador de posición o un «hace 6 min» no se
leían. Ahora toda letra pasa 4.5:1 contra el fondo, la tarjeta y un campo, en las cuatro paletas y
en los dos modos; la única excepción es la de un botón apagado. `check_palette.py` lo mide.

**Lo que se mide es lo que se usa como texto.**
La marca (`--brand`) no parecía texto, pero lo es en `.btn`, `.btn-soft`, los enlaces y los
segmentos, encima de un campo. En Lavanda oscura, `#A881FC` sobre un campo daba 4.4:1; pasó a
`#AB85FC`. Lo mismo con el verde y el turquesa como texto en Lavanda clara
(`--success-text` `#0D795C`, `--action-text` `#00767E`).

## Marco y pantallas

**La pantalla de entrada es la excepción al minimalismo.**
Todas las demás pantallas sirven a alguien que ya eligió la aplicación y viene a hacer una tarea:
ahí, cada palabra de más estorba. La entrada es otra cosa: es la puerta, lo primero que ve quien
todavía no la usa (o quien decide si comprarla), y funciona como una mini landing que vende. Una
entrada minimalista (un logo y dos campos) no dice qué es ni por qué conviene, y desperdicia el
único momento en que la persona mira con calma. Lo que lleva, como la portada de PancakeSwap:

- **un título grande con la promesa**, en Kanit, que diga qué gana la persona;
- **la entrada a mano en el primer vistazo**: el botón o el formulario, sin bajar, y su botón es la
  única acción fuerte;
- **tres características técnicas** (anda sin conexión, en el celular y en la computadora, los
  datos están seguros) y **tres funcionalidades con impacto visual** (una cifra grande, una mini
  captura o una ilustración por cada una), en tarjetas del kit;
- **«Conocer más»** (por ejemplo, el manual), suave, para quien quiere leer antes de entrar;
- **una muestra viva de la aplicación**: una pantalla real de la maqueta, chica y con algo que se
  mueve (un total que sube, un renglón que entra), que convence más que una captura quieta.

Sigue usando la paleta, la letra y las piezas del kit; lo que cambia es la cantidad de texto y de
color. En el celular va todo en una columna, con la entrada arriba.

**Lo que más destaca en la entrada es el contraste, no la cantidad.** Se probaron dos entradas. La
primera era una portada toda clara, con secciones que se desplazan. La segunda partió de la entrada
que el proyecto ya tenía: a la izquierda, una escena oscura y honda con letra blanca y la foto de un
local real asomando; a la derecha, la tarjeta clara de entrar; y en el medio, un celular inclinado
vendiendo que une las dos mitades. La segunda ganó, porque el ojo va derecho al corte entre lo oscuro
y lo claro y la foto dice «esto es para tu negocio» antes de leer nada. Por eso:

- **Si el proyecto ya tiene una entrada que gusta, se parte de ella** y se la viste con el kit, en
  lugar de inventar otra.
- **La escena oscura va oscura también en modo claro**, tomando el tono más hondo de la paleta;
  sobre la foto, un velo de ese tono, así acompaña las cuatro paletas.
- **La muestra de la aplicación se arma con las piezas del kit**, no con una imagen, para que siga
  la paleta y el modo.
- **Los bloques son pocos y con jerarquía:** la promesa grande, la tarjeta de entrar grande y las
  tres técnicas como sellos chicos; las tres funcionalidades, como renglones con ícono y su «?».

**La paleta se elige en la configuración, aparte del modo.**
Si la aplicación tiene una pantalla de configuración, la paleta va ahí, en su renglón «Colores»,
con la muestra de colores: tarjetitas que muestran cada paleta, no una lista de nombres
(«Arcilla» no dice nada; la tarjetita naranja y crema, sí). El modo no se repite ahí: está en el sol
y la luna. Son dos elecciones distintas que se combinan (Bosque oscuro, Lavanda clara), y
mezclarlas en un solo control obliga a elegir de nuevo una al cambiar la otra.

**Un fundido no corta al otro.**
Cada `startViewTransition` nuevo cancela el que está corriendo, y la promesa del cancelado queda
rechazada en la consola («Transition was skipped» o «aborted»). Pasaba al cambiar el modo y la paleta
a la vez (o «Volver a como viene», que cambia las dos): el primer fundido se cortaba en seco y
`screenshots.py` fallaba por el error. `theme.js` los pone en fila: si hay un fundido en curso, el
cambio siguiente espera a que termine, y los que se juntan en la espera van en un mismo fundido.

**La píldora de las pestañas se vuelve a medir con `document.fonts.ready` y cada vez que cambia
su contenido.**
La píldora se ubica midiendo la pestaña elegida. Si se mide antes de que cargue Kanit, mide el
texto con la letra de reemplazo (más angosta) y queda corta o corrida. Y si una pestaña suma un
número («Para retirar 2»), se ensancha y la píldora queda atrás. El marco ya la vuelve a medir
al cargar las letras, con un `ResizeObserver` y en `Mock.setCount`; si cambiás el texto de una
pestaña a mano, llamá a `Mock.placeInk(true)`.

**El marco no copia los botones de la cabecera en una pantalla sin permiso.**
Si la persona no tiene permiso, la pantalla muestra el aviso, y nada más. Un «Nuevo» o un
«Exportar» en la cabecera de una pantalla prohibida es una puerta pintada: invita a tocar algo
que no anda y contradice el aviso. Tampoco se muestran las pestañas.

**Las clases del marco no se reusan en las piezas.**
Una regla del marco con un nombre genérico (`.main`) se le aplicó a la parte central de cada
renglón de lista (`.item .main`) y cada renglón midió lo que la pantalla entera. Las reglas del
marco van colgadas de su contenedor (`.app > .main`); al agregar una regla, buscá si el nombre
ya existe.

**Lo poco usado va al «…».**
Imprimir, exportar, ver los costos, bajar un resumen: se usan una vez por semana. En la
cabecera compiten con la tarea; en el «…» están a dos toques. Con `data-dots-item` el marco
los pasa solo.

**Lo que una regla obliga a mostrar se muestra, pero corto.**
Un dato legal, una condición, un tope: va en una línea `.quiet` o en un desplegable con
`.sum-val` que diga qué hay adentro. No se esconde en una ayuda (la persona tiene que verlo
sin tocar) ni ocupa el lugar de la tarea.

**Poco texto.**
Cada palabra de más es algo que la persona tiene que leer para encontrar la tarea. Títulos de
una o dos palabras, botones con un verbo, la explicación en la ayuda «?». En el celular, todavía
menos: lo que en la computadora es «Lo que lleva el pedido» en el celular es «Lleva».

**«Deshacer» antes que «¿Seguro?».**
Una confirmación se acepta sin leer; un «Deshacer» de cinco segundos en la tostada protege igual
y no frena a nadie. La confirmación queda para lo que no se puede deshacer, con `.btn-danger.strong`.

## Archivos y capturas

**Las letras son locales y la página se abre sola, sin internet.**
La maqueta se abre con doble clic, en un tren, en la computadora de alguien sin conexión o
detrás de un proxy que bloquea Google Fonts. Si la letra viene de afuera, en esos casos se ve
con la letra del sistema y parece otro diseño. Por eso Kanit y Manrope están en `kit/fonts/` y
no hay ningún `<link>` ni `<script>` a internet. Por lo mismo, los íconos están dibujados en
`icons.js` y no se piden a un CDN.

**Una captura clara y una oscura por pantalla, de menos de 150 KB, con Playwright.**
Quien aprueba mira capturas en el teléfono, en un chat o en un tablero: tienen que pesar poco y
mostrar los dos modos, porque un error de color casi siempre aparece en uno solo.
`screenshots.py` las saca con el movimiento apagado (si no, salen a mitad de una animación) y
las reduce de colores si pasan del límite.

**Las maquetas no llevan pruebas: se abren y se mira la consola.**
Son descartables y cambian con cada opinión; una prueba sobre una maqueta se mantiene más de lo
que dura la maqueta. Lo que sí importa es que no haya errores: un error de JS deja la pantalla a
medio armar, y un ícono que falta deja un hueco. `screenshots.py` junta la consola y falla si
hay errores o avisos.

**Las capturas se miran.**
Que el script diga «sin errores» no dice que se vea bien: un renglón puede medir 800 px sin un
solo error en la consola. Abrí cada captura antes de entregar.

## Datos

**Datos inventados y verosímiles, sin datos personales.**
Con «Lorem ipsum» y «Producto 1» nadie puede juzgar si la pantalla sirve: no se ve si los nombres
largos entran ni si los montos se leen. Con datos reales de personas (nombres, correos,
teléfonos, documentos) la maqueta no se puede compartir. Por eso: productos, montos, horarios y
cantidades creíbles del rubro, y personas de mentira («Usuario de prueba», «Mesa 4», «Cliente de
mostrador»). Incluí siempre un nombre largo, un monto grande y un caso vacío.

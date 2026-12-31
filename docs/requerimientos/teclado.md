# TE — Teclado: las flechas y los atajos

Dos ampliaciones pedidas por el responsable, **solo para la computadora**: recorrer la aplicación con las flechas
(prioridad media) y atajos que cada persona puede cambiar (prioridad baja). Caso de uso:
[CU-24](../casos-de-uso/CU-24-teclado.md). Lo relevado, qué se toma de la aplicación anterior del responsable, las
teclas de cada pantalla y las fuentes: [analisis/teclado.md](../analisis/teclado.md).

**Tipos:** `[SI]` es lo que decidió el responsable. `[OK]` es un detalle resuelto con la opción más simple.

**Palabras:** el **cursor** es el del navegador: la rayita en una caja de texto o el borde de un botón. La **marca**
es el recuadro que mueven las flechas. Una **ventana** es todo lo que se abre encima: ventana, menú desplegable,
calendario.

## Alcance

- **RF-TE-01** `[SI]` **Solo en la computadora.** En el celular no hay marca, ni atajos, ni su lugar en Configuración:
  es la excepción de RNF-06.
- **RF-TE-02** `[OK]` **Nada depende del teclado ni del mouse:** lo que tiene una tecla tiene su botón, y todo se
  alcanza con las flechas; las cajas, también con Tab (RF-TE-08). Lo que se arrastra (el tablero) tiene su botón «Pasar a…»; la
  excepción es dibujar sobre una captura (RF-EM-04), que es con el mouse o con el dedo. Quien no
  toca las flechas ni Alt no ve ningún cambio, salvo el cursor en la caja principal (RF-TE-44), Esc en una caja
  (RF-TE-09) y Tab (RF-TE-08).

## Las flechas

- **RF-TE-03** `[SI]` **Dos focos:** las flechas mueven la marca por todo, también por las cajas de texto, y el cursor no
  entra en ninguna. Entra con Enter sobre la caja marcada, o con Tab, con lo que la caja tiene elegido: lo que se escribe
  lo reemplaza (en una de varios renglones, el cursor queda en el texto). Sale con Esc o con Tab. Desde un buscador, las
  flechas marcan lo encontrado sin sacar el cursor, y se puede seguir escribiendo.
- **RF-TE-04** `[SI]` **La marca llega a todo lo que se toca:** el menú, las pestañas, los renglones, las tarjetas de un
  tablero y cada botón, interruptor, opción, enlace y lista de cualquier pantalla o ventana, también «Cobrar». No se para
  en lo apagado ni en lo escondido, y nunca va sola a un botón que cobra, borra o saca algo.
  - **Un grupo es una sola parada,** en la que está elegida: el menú, las pestañas (las de la sección y las de adentro
    de una pantalla), los filtros, las opciones de las que se elige una y los días de un
    calendario.
  - **Un renglón también es una parada;** → pasa por sus botones. En Vender, lo que tiene un renglón está en la ventana
    que abre Enter, y → va al panel de cobrar.
  - **En una cantidad** para en su número. Con el cursor adentro, ← y → son «−» y «+».
- **RF-TE-05** `[SI]` **Se mueve por lo que se ve:** ← y → van por el mismo renglón de la pantalla; ↑ y ↓, al de arriba y al
  de abajo, en el orden en que se lee.
  - Pasado el último de su renglón, ← y → van a lo que hay a ese costado: otra columna o el menú. Desde la primera
    pestaña de adentro de una pantalla, ← va antes a las de la sección.
  - El menú se recorre con ↑ y ↓; → entra a la pantalla: a las pestañas de la sección, a las de adentro, a los
    renglones o al buscador, lo primero que haya.
  - Sin nada marcado, ↓ va directo al primer renglón, también desde el buscador, y ↑ al último; ← va a las pestañas de
    la sección o al menú, y → entra a la pantalla.
  - Un segundo renglón de pestañas de la sección es otra parada: ↓ baja a él desde el primero y ↑ vuelve.
  - Bajando, la marca saltea un «?» que está solo; subiendo, para en él.
  - En un tablero, ↑ y ↓ se quedan en la columna; desde la primera tarjeta, ↑ va a lo que está arriba del tablero.
  - En las puntas se queda: no da la vuelta. La pantalla se corre sola para que la marca se vea.
- **RF-TE-06** `[SI]` **Enter abre lo marcado,** lo mismo que un clic; en una caja de texto, pone el cursor. Pasar por encima nunca elige. Sin nada marcado,
  Enter es de donde está el cursor, como hoy: en una caja confirma, en un botón lo aprieta. Con el buscador vacío no
  hace nada.
- **RF-TE-07** `[SI]` **Con el cursor en una caja, las cuatro flechas son del texto,** como en cualquier página: nunca
  sacan el cursor.
  - **En un buscador,** ↑ y ↓ van a lo encontrado, porque en un solo renglón no le sirven al texto; ← y → mueven la
    rayita, y con el buscador vacío van a las pestañas o a la pantalla. Con su lista abierta, ↑, ↓ y Enter son de la lista.
  - `[OK]` **En una cantidad,** ← y → son «−» y «+», y el número también se puede escribir; ↑ y ↓ siguen a lo que está
    alrededor, para vender solo con las flechas (RF-TE-39).
  - `[OK]` **En una fecha,** ↓ abre su calendario.
  - Con algo marcado, las cuatro flechas son de la marca.
- **RF-TE-08** `[SI]` **Tab va solo por las cajas;** a lo demás se llega con las flechas. Va por las cajas donde se escribe,
  también las de fecha, las cantidades y las de buscar, de la pantalla o de la ventana de arriba, en el orden en que se
  leen, desde donde esté el cursor o la marca; Mayús + Tab vuelve. Sobre una caja marcada, Tab entra en ella.
  - **Después de la última** va al botón principal de esa ventana o de ese formulario, si se puede apretar (completar, Tab,
    Enter), y de ahí a la primera. Al que cobra, borra, anula o cierra la caja llega solo cuando ya se escribió algo en esa
    ventana; en Vender, «Cobrar» no está en la vuelta.
  - **Donde no hay ninguna caja,** es el del navegador: va por los botones.
  - **Nunca sale de una ventana abierta.** En el celular, y en las pantallas de antes de entrar, es el del navegador.
- **RF-TE-09** `[SI]` **Esc, con el cursor en una caja,** lo saca y deja la marca en esa caja, con lo escrito como estaba;
  también en una ventana, que se cierra con el Esc siguiente. Si la caja tiene su lista o su calendario abierto, los
  cierra. Con el cursor en otro lado, cierra la ventana de más arriba; sin ventanas, saca la marca.
- **RF-TE-10** `[OK]` **Ventanas:** al abrirse, el cursor va a su primera caja o, si pide confirmar, al botón que
  **no** lo hace. `[SI]` La de cobrar una venta empieza en «Cobrar» (RF-VE-15): pasa en cada venta; si vuelve sola, en «Volver». No toma un Enter en
  sus primeros 0,6 s, ni uno mantenido, ni el de un lector. En una lista desplegable queda marcada la opción elegida; en el calendario, el día elegido, y las
  flechas cambian de día y de semana. Al cerrarse, el cursor y la marca vuelven a donde estaban.
- **RF-TE-11** `[SI]` **Cuándo se ve la marca:** aparece con la primera flecha y se va al hacer clic, al escribir, con
  Tab o con Esc, salvo el que saca el cursor de una caja. `[OK]` **Lo que se escribe, o lo que lee un lector de códigos, con
  algo marcado y el cursor en ninguna caja** va al buscador de la pantalla o de la ventana, para que no se pierda; si no
  tiene, a ningún lado. En Inventario los números siguen siendo la cantidad (RF-TE-16). Se ve igual en todas las pantallas y se distingue del cursor por la forma, no solo por el color.
- **RF-TE-12** `[OK]` **Una tecla hace una sola cosa.** Con algo marcado, Enter es de la marca y de nada más: no aprieta
  también el botón que tenga el cursor.
- **RF-TE-13** `[SI]` **Una tecla mantenida no repite la acción:** Enter, la barra espaciadora y los atajos actúan una
  sola vez. Las flechas sí se repiten. Un atajo apretado dos veces por error hace una sola
  cosa: la misma tecla espera 0,6 s, o 0,25 s si saca renglones, y lo que recién aparece (una pantalla, una ventana)
  no recibe otra por 0,6 s; tampoco un Enter la marca que aparece sola (RF-TE-41). Mover el cursor, «Deshacer», el menú y las pestañas no esperan nunca.
- **RF-TE-14** `[OK]` **Un lector de códigos que escribe como teclado no aprieta botones:** un Enter que llega a menos
  de 50 ms de otro carácter no activa un botón. En una caja funciona como hoy. En el buscador de productos, un código de barras
  entero encuentra su producto, y Enter lo elige. El MVP escanea con la cámara
  (RF-VE-01): protege si se suma un lector de mano. `[SI]` En la cantidad de un renglón de Vender, tres teclas pegadas o más
  son un código: la cantidad queda como estaba y, si el código es de un producto, se suma a la venta.
- **RF-TE-15** `[OK]` **Lectores de pantalla:** se enteran de lo marcado sin que el cursor se mueva. Con el cursor en
  una caja, la caja señala el renglón marcado (`aria-activedescendant`); en los demás casos, una región de avisos dice
  su nombre y su lugar («Clientes, 5 de 15»); de una caja, su etiqueta. Cada renglón que abre algo tiene un botón con su nombre, así también lo
  alcanza un lector de pantalla.
- **RF-TE-16** `[OK]` **Lo que ya usa las teclas las conserva:** dentro del dibujo de Procesos, las flechas, Tab y las
  letras son suyas (RF-PN-18), y Esc sale del dibujo; en Inventario, con el cursor fuera de una caja, los números y la
  coma escriben la cantidad y Enter la guarda si no hay nada marcado. Al guardar, el cursor va al buscador: lo que se escribe o
  lee un lector es el próximo producto, nunca otra cantidad; para corregir se tocan los números de la pantalla, o Esc y se
  escribe; las paletas de colores siguen como hoy.
- **RF-TE-44** `[SI]` **Al abrir una pantalla, el cursor está en su caja principal,** listo para escribir: el buscador, o la
  caja de lo que se viene a hacer. Vale también al volver a la pantalla; en una ventana, es su primera caja (RF-TE-10).
  - **La tienen** Vender, Planilla, Productos, Historial, Inventario, Pedido (en borrador), Recepción (a mano), Clientes,
    Recibos, Empleados, Parámetros (su buscador), Usuarios («Correo») y Atajos de teclado.
  - **Las demás no tienen:** sus cajas cambian algo que ya está guardado (el nombre de un rol) o son de
    un paso posterior (el comentario de una anomalía), y ahí se escribiría sin querer. El cursor no está en ninguna y las
    flechas andan enseguida.
  - Si los datos tardan y la persona ya apretó una tecla, hizo clic o escribe en otra caja, el cursor no se mueve. En el
    celular no pasa: abriría su teclado.
- **RF-TE-17** `[OK]` **La marca no se pierde:** si desaparece su renglón, pasa al que quedó en su lugar; si la lista se
  reordena, lo sigue; con «Ver más antiguas», va al primero de los nuevos.

## Vender solo con las flechas y Enter

- **RF-TE-39** `[SI]` **Una venta entera se hace con las cuatro flechas, Enter y las palabras de la búsqueda,** sin Tab, Alt,
  Esc ni mouse: buscar, cantidad, ganancia, precio a mano, sacar un renglón, factura, cliente, cómo paga, cobrar y
  «Deshacer». Cada ventana del camino se termina y se cierra con sus botones.
- **RF-TE-40** `[SI]` **Enter en un renglón abre «Producto»,** con su cantidad (el cursor empieza ahí; Enter cierra),
  «Precio a mano», «Sacar», la ganancia y las secciones, que se abren con Enter.
- **RF-TE-41** `[SI]` **Un producto que nunca se vendió pide su ganancia solo:** al sumarlo con el teclado, la marca va a sus
  porcentajes, en el mismo renglón, y el cursor sigue en el buscador. ← y → la mueven, Enter elige y la marca pasa al
  renglón; en «Otro», Enter abre su caja, y otro Enter aplica lo escrito. El renglón lo dice: «Nunca se vendió: elegí la ganancia (← → y Enter), o tocá el lápiz para poner el precio a
  mano». En la ventana «Producto» sin precio, la marca empieza también ahí. En los primeros 0,6 s no toma un Enter.
- **RF-TE-42** `[SI]` **«Cobrar» lleva a lo que falta:** en la computadora, si falta un precio («Falta el precio de 1
  producto»), apretarlo, con Enter, su atajo o el mouse, muestra los porcentajes del primero que no lo tiene; si es la
  cuenta corriente en un corte, abre «Cómo paga».
- **RF-TE-43** `[SI]` **Después de cobrar,** el cursor está en el buscador y nada queda marcado: otro Enter no hace nada.
  «Deshacer» se alcanza con ↓. Un Enter mantenido, el de un lector de códigos y el del buscador nunca cobran.

## Alt + 0 y Alt + .

- **RF-TE-18** `[SI]` **Alt + 0 lleva la marca al menú,** a la sección abierta, con «Más» desplegado. Ahí cada sección
  muestra su letra y se abre con la letra sola, sin Alt. Esc vuelve a donde se estaba, con el cursor en su caja.
- **RF-TE-19** `[SI]` **Alt + . muestra «Otras cosas»:** las acciones del renglón marcado que no tienen letra propia;
  sin renglón marcado, las de la cabecera de la pantalla. Se recorre con ↑ y ↓, se elige con Enter o con su letra
  sola, y Esc lo cierra. Abre también con el cursor en una caja, sin escribir nada. `[SI]` La lista se arma con los
  botones que ya están en el renglón o en la cabecera: no agrega ningún botón a las pantallas.

## Atajos

- **RF-TE-20** `[SI]` **Un atajo es Alt y una letra.** Se usan también un número o el punto en los que valen en toda
  la aplicación. Sin Ctrl, que es del navegador; sin Alt + Mayús, sin teclas de función, y sin Alt + D, E ni F, que
  son del navegador. Valen también con el cursor en una caja, y no escriben nada en ella. AltGr no es Alt: @, # y \ se
  escriben como siempre.
- **RF-TE-21** `[SI]` **Como mucho ocho letras de fábrica por pantalla,** para lo que más se hace. Lo demás se alcanza
  con las flechas o con Alt + . La misma acción lleva la misma letra en todas: B busca, S escanea, P hace lo
  principal de la pantalla y X saca o anula. Los que valen en toda la aplicación no cuentan en las ocho. Lista:
  [analisis/teclado.md](../analisis/teclado.md#teclas-de-fábrica).
- **RF-TE-22** `[SI]` **Las letras se ven sobre sus botones mientras Alt está apretado** y se van al soltarlo. No hay
  letras a la vista el resto del tiempo.
- **RF-TE-23** `[SI]` **Un atajo hace en el momento lo mismo que un clic en su botón,** también cobrar y borrar, con su
  mismo «Deshacer» o su misma ventana para confirmar. Si el botón está apagado, guardando o no está, no hace
  nada. Lo escrito en la caja se guarda antes, como al salir de ella con el mouse. El de un renglón va al marcado; si no hay, al que
  tiene el cursor. Desde el buscador, al último que se sumó; desde otro lado, al abierto. Con la marca en el menú o en
  una pestaña, a ninguno.
- **RF-TE-24** `[SI]` **Lo que hoy no tiene «Deshacer» ni confirmación** no se hace con una tecla sola: su atajo lleva
  el cursor al botón, y Enter lo hace. Son los de [esta
  lista](../analisis/teclado.md#acciones-sin-deshacer-ni-confirmación). Vale igual si la persona les cambia la tecla.
- **RF-TE-25** `[SI]` **Un atajo se repite solo en pantallas distintas.** Los que valen en toda la aplicación no se
  repiten en ninguna. Con una ventana abierta valen los de la ventana, donde P es su botón principal; los de la
  pantalla esperan. En la ventana que cierra la caja, P solo lleva el cursor a «Cerrar la caja» y Enter la cierra;
  abrirla es en el momento.
- **RF-TE-26** `[SI]` **Son de cada persona y se cambian en Configuración,** en «Atajos de teclado» (P-25): valen en cualquier
  computadora donde entre. No hace falta ningún permiso.
  - Se toca una acción, se aprieta la tecla nueva y queda, sin «Guardar». Esc la deja como estaba.
  - Si la tecla ya es de otra acción, dice cuál y ofrece «Cambiarlas de lugar» o «Cancelar».
  - Si no se puede usar, dice por qué: «Esa tecla la usa el navegador; elegí otra.».
  - «Volver a como viene» está en cada una y para todas juntas, con «Deshacer».
  - `[OK]` Una acción sin letra de fábrica está en la lista «Sin tecla», para ponerle una. La lista tiene buscador.
- **RF-TE-27** `[SI]` **Permisos y cambios de poder:** el atajo de algo que la persona no puede hacer no hace nada, no
  muestra letra y no está en su lista (RF-US-22). El servidor decide, como siempre. Un cambio de poder pide la huella
  (RF-US-29) igual que desde el botón, y viene «Sin tecla».
- **RF-TE-28** `[OK]` **Cuando cambia la aplicación:** quien no tocó una tecla recibe la de fábrica nueva; quien la
  eligió la conserva. Si chocan, gana la de la persona y la otra acción queda «Sin tecla».

## Fallas de hoy que corrige la primera parte

- **RF-TE-29** `[OK]` Se corrigen con el módulo de las flechas:
  - renglones cuyo detalle se abre solo con el mouse (Historial, Ventas del día y Clientes), y los que se tocan pero
    no se alcanzan con el teclado en Vender, Planillas y Productos;
  - Tab se escapa de una ventana abierta a lo que está detrás;
  - mantener Enter repite la acción (sobre «Más», la cantidad pasa de 1 a 9);
  - al abrir una lista desplegable, las flechas no la recorren;
  - un lector de códigos que escribe, con el cursor en «Cobrar», cobra la venta.

## Para quien construye

- **RF-TE-30** `[SI]` **En módulos propios, para reutilizarlos en otras aplicaciones:** dos,
  `src/modules/keyboard-navigation/` (las flechas) y `src/modules/shortcuts/` (los atajos). No saben nada de
  Ferrebress, y otro proyecto copia el que quiera leyendo solo su carpeta y su README.
- **RF-TE-31** `[SI]` **La base es el paquete de teclado de la aplicación anterior del responsable,** traído a los dos
  módulos y pasado a inglés y a `src/CONVENTIONS.md`, con los cambios de
  [analisis/teclado.md](../analisis/teclado.md#2-qué-viene-de-la-base).
- **RF-TE-32** `[SI]` **Límite:** el módulo hace; la aplicación le pasa lo suyo.

  | | Hace el módulo | Le pasa la aplicación |
  |---|---|---|
  | `keyboard-navigation` | La marca y sus zonas, Enter, Tab de caja en caja, tecla mantenida, lector de códigos, avisos al lector de pantalla, y las funciones «ir al menú» y «otras cosas» | Si está prendido (la computadora), las marcas en su HTML, los textos, cómo se dibuja la lista de «Otras cosas», y el aspecto (variables CSS) |
  | `shortcuts` | Leer teclas y AltGr, teclas prohibidas, el mapa de cada persona, choques y cambio de lugar, qué vale en cada pantalla y ventana, llevar al botón de lo que no se deshace, avisar qué letra mostrar | Las acciones (id, nombre, tecla de fábrica, qué hace o a qué botón lleva), cuáles puede hacer la persona, qué pantalla está arriba, lo elegido y cómo guardarlo, y los textos |
- **RF-TE-33** `[SI]` **Quién importa a quién:** cada módulo se importa solo a sí mismo; ni Ferrebress, ni otro
  módulo, ni el uno al otro. `ui-kit` no los importa y ellos no importan `ui-kit`: se entienden por el HTML estándar
  (`role`, `aria-*`, `disabled`, `inert`) y unos pocos atributos `data-*`. La aplicación los junta. Lo verifica
  ESLint, como en los demás.
- **RF-TE-34** `[OK]` **Sirven sin ningún framework y con HTML común:** son TypeScript del navegador, sin librerías. La
  pantalla «Atajos de teclado» es de la aplicación, hecha con las funciones del módulo.
- **RF-TE-35** `[OK]` **Sin servidor ni almacenamiento propios.** `shortcuts` trae en `shared/` la forma de lo elegido
  y su revisión con `valibot`, para la ruta de la aplicación, que guarda solo lo cambiado, con tope y solo de la
  propia cuenta.
- **RF-TE-36** `[SI]` **README y pruebas propias:** cada README, para el agente de otro proyecto, trae un ejemplo
  mínimo que funciona fuera de Ferrebress. Las pruebas corren con una aplicación inventada, al 100 %, y un recorrido
  en una página de HTML común, sin `ui-kit`.
- **RF-TE-37** `[OK]` **No pesa al abrir:** los dos se cargan después de la primera pantalla. Medido
  (RNF-20): la primera carga crece 1,1 KB gzip (86,2 de 100), revisado en ADR-0058; `js.keyboard`, los dos juntos,
  < 12 KB.
- **RF-TE-38** `[OK]` **Nada queda afuera sin decirlo:** una prueba recorre cada pantalla y falla si algo que se toca
  no se alcanza con las flechas, o una caja con Tab; otra, si una pantalla pasa de ocho letras, dos chocan o una acción no existe.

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
  alcanza con las flechas, con Tab o con un atajo. Lo que se arrastra (el tablero) tiene su botón «Pasar a…». Quien no
  toca las flechas ni Alt no ve ningún cambio.

## Las flechas

- **RF-TE-03** `[SI]` **Dos focos:** el cursor queda en su caja de texto y las flechas mueven la marca, sin sacarlo. Se
  puede seguir escribiendo en el buscador con un renglón marcado.
- **RF-TE-04** `[SI]` **La marca recorre el menú, las pestañas y los renglones,** también las tarjetas de un tablero y
  las opciones de una lista abierta. Nunca se para en un botón como «Cobrar». No se para en lo apagado ni en lo
  escondido. `[SI]` Son pestañas las de la sección y también las de adentro de una pantalla o de una tarjeta: los
  grupos de Parámetros, «Lo que debe / Pagos», «Lista / Tablero» y los filtros a la vista de los que se elige uno. Lo
  que se elige para completar un dato («Factura A / B») no es una pestaña: se alcanza con Tab.
- **RF-TE-05** `[OK]` **Cómo se mueve:**
  - ↑ y ↓ recorren los renglones de la pantalla; ← lleva a las pestañas de la sección y, desde la primera, al menú.
    Desde un renglón, ← y → llevan al menú.
  - En las pestañas, ← y → pasan de una a otra, y ↓ y ↑ van a lo que está abajo y arriba en la pantalla: otras
    pestañas o los renglones. Un grupo de pestañas es una sola parada, en la que está abierta. Desde el primer
    renglón, ↑ vuelve a las pestañas.
  - Un segundo renglón de pestañas de la sección es otra parada: ↓ baja a él desde el primero y ↑ vuelve.
  - Desde la primera pestaña de adentro de una pantalla, ← va a las de la sección o, si no hay, al menú.
  - En el menú, ↑ y ↓ lo recorren y → entra a las pestañas de la sección; si no hay, a las de la pantalla, y si
    tampoco hay, a los renglones.
  - Sin nada marcado, ↓ va directo al primer renglón, también desde el buscador; si no hay renglones, a las pestañas.
    → entra a las pestañas, como desde el menú; si no hay ninguna, va al menú.
  - En un tablero, ← y → cambian de columna; desde la primera, ← va al menú. Desde la primera tarjeta de una columna,
    ↑ va a las pestañas de arriba.
  - En las puntas se queda: no da la vuelta. La pantalla se corre sola para que la marca se vea.
- **RF-TE-06** `[SI]` **Enter abre lo marcado,** lo mismo que un clic. Pasar por encima nunca elige. Sin nada marcado,
  Enter es de donde está el cursor, como hoy: en una caja confirma, en un botón lo aprieta. Con el buscador vacío no
  hace nada.
- **RF-TE-07** `[OK]` **Con el cursor en una caja con texto,** ← y → mueven la rayita; mueven la marca solo desde el
  principio o el final. En una caja de varios renglones, las cuatro flechas son del texto. Una caja con su lista abierta
  usa ↑, ↓ y Enter para la lista, como hoy.
- **RF-TE-08** `[SI]` **Tab es el del navegador:** va por las cajas y los botones, en orden, y Mayús + Tab vuelve. Con
  una ventana abierta, no sale de ella; Esc la cierra.
- **RF-TE-09** `[SI]` **Esc** cierra la ventana de más arriba, como hoy. Sin ventanas, saca la marca.
- **RF-TE-10** `[OK]` **Ventanas:** al abrirse, el cursor va a su primera caja o, si pide confirmar, al botón que
  **no** lo hace. En una lista desplegable queda marcada la opción elegida; en el calendario, el día elegido, y las
  flechas cambian de día y de semana. Al cerrarse, el cursor y la marca vuelven a donde estaban.
- **RF-TE-11** `[SI]` **Cuándo se ve la marca:** aparece con la primera flecha y se va al hacer clic, al escribir, con
  Tab o con Esc. Se ve igual en todas las pantallas y se distingue del cursor por la forma, no solo por el color.
- **RF-TE-12** `[OK]` **Una tecla hace una sola cosa.** Con algo marcado, Enter es de la marca y de nada más: no aprieta
  también el botón que tenga el cursor.
- **RF-TE-13** `[SI]` **Una tecla mantenida no repite la acción:** Enter, la barra espaciadora y los atajos actúan una
  sola vez. Las flechas sí se repiten. Un atajo apretado dos veces por error hace una sola
  cosa: la misma tecla espera 0,6 s, o 0,25 s si saca renglones, y lo que recién aparece (una pantalla, una ventana)
  no recibe otra por 0,6 s. Mover el cursor, «Deshacer», el menú y las pestañas no esperan nunca.
- **RF-TE-14** `[OK]` **Un lector de códigos que escribe como teclado no aprieta botones:** un Enter que llega a menos
  de 50 ms de otro carácter no activa un botón. En una caja funciona como hoy. El MVP escanea con la cámara
  (RF-VE-01): protege si se suma un lector de mano.
- **RF-TE-15** `[OK]` **Lectores de pantalla:** se enteran de lo marcado sin que el cursor se mueva. Con el cursor en
  una caja, la caja señala el renglón marcado (`aria-activedescendant`); en los demás casos, una región de avisos dice
  su nombre y su lugar («Clientes, 5 de 15»). Cada renglón que abre algo tiene un botón con su nombre, así también se
  alcanza con Tab.
- **RF-TE-16** `[OK]` **Lo que ya usa las teclas las conserva:** dentro del dibujo de Procesos, las flechas, Tab y las
  letras son suyas (RF-PN-18), y Esc sale del dibujo; en Inventario, con el cursor fuera de una caja, los números y la
  coma escriben la cantidad y Enter la guarda si no hay nada marcado; las paletas de colores siguen como hoy.
- **RF-TE-17** `[OK]` **La marca no se pierde:** si desaparece su renglón, pasa al que quedó en su lugar; si la lista se
  reordena, lo sigue; con «Ver más antiguas», va al primero de los nuevos.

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
  con las flechas, con Tab o con Alt + . La misma acción lleva la misma letra en todas: B busca, S escanea, P hace lo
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
  | `keyboard-navigation` | La marca y sus zonas, Enter, Tab dentro de una ventana, tecla mantenida, lector de códigos, avisos al lector de pantalla, y las funciones «ir al menú» y «otras cosas» | Si está prendido (la computadora), las marcas en su HTML, los textos, cómo se dibuja la lista de «Otras cosas», y el aspecto (variables CSS) |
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
  < 8 KB.
- **RF-TE-38** `[OK]` **Nada queda afuera sin decirlo:** una prueba recorre cada pantalla y falla si algo que se toca
  no se alcanza con el teclado; otra, si una pantalla pasa de ocho letras, dos chocan o una acción no existe.

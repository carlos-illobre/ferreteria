# TE — Teclado: cursor de las flechas y atajos

Dos ampliaciones pedidas por el responsable, **solo para la computadora**: usar toda la aplicación con el teclado
(prioridad media) y atajos que se pueden cambiar (prioridad baja). Caso de uso:
[CU-24](../casos-de-uso/CU-24-teclado.md). Lo relevado, las alternativas, la lista de atajos y las fuentes:
[analisis/teclado.md](../analisis/teclado.md).

**Borrador de análisis:** todo tipo está propuesto (`[SI?]`, `[OK?]`) hasta que el responsable lo apruebe. Lo que
depende de una pregunta la cita ([preguntas pendientes](../analisis/preguntas-pendientes.md)).

**Palabras:** el **cursor** es el recuadro que se mueve con las flechas. **Escribir** es estar dentro de una caja de
texto, con la rayita que titila. Una **zona** es una parte de la pantalla: el menú, la cabecera, las pestañas, una
grilla, una tarjeta. Una **ventana** es todo lo que se abre encima: ventana, menú desplegable, calendario.

## Alcance

- **RF-TE-01** `[SI?]` **Solo en la computadora.** Toda acción que se hace con el mouse se hace también con el
  teclado, sin tocar el mouse. Lo que se arrastra tiene su camino con teclas (el tablero, con «Pasar a…»). Es una
  excepción a RNF-06: en el celular no hay cursor, ni atajos, ni su pantalla. → Q-132
- **RF-TE-02** `[SI?]` **El mouse sigue igual.** Quien no toca las flechas no ve ningún cambio en las pantallas.

## Cursor

- **RF-TE-03** `[SI?]` **Dos formas de estar en la pantalla, que se ven distintas:** escribiendo en una caja, o con el
  cursor sobre algo. Hay siempre una sola a la vez: una tecla nunca hace dos cosas. → Q-127
- **RF-TE-04** `[SI?]` **Dónde se para:** en todo lo que se puede tocar y se ve: secciones del menú, pestañas, botones,
  enlaces, opciones, renglones que se abren, tarjetas, días del calendario, ayudas «?» y cajas de texto. No se para en
  lo apagado, lo escondido ni lo que queda tapado por una ventana.
- **RF-TE-05** `[SI?]` **Cómo se mueve:** cada flecha va a lo más cercano en esa dirección, primero dentro de la zona y,
  si no hay más, en la zona vecina.
  - En una grilla, ↑ y ↓ cambian de renglón en la misma columna; ← y → recorren lo que tiene el renglón. El renglón
    entero también es un lugar, si tocarlo abre algo.
  - Al volver a una zona, el cursor vuelve a donde estaba en ella.
  - En el borde de la pantalla se queda: no da la vuelta.
  - `[OK?]` Inicio y Fin van al principio y al final del renglón; Ctrl + Inicio y Ctrl + Fin, al de la zona; Re Pág y
    Av Pág avanzan lo que entra en pantalla.
- **RF-TE-06** `[SI?]` **Moverse nunca elige.** Pasar por una pestaña, un porcentaje o un color no lo cambia: se elige
  con **Enter** o la **barra espaciadora**.
- **RF-TE-07** `[SI?]` **Cajas de texto:**
  - Al llegar con las flechas, el cursor queda **sobre** la caja y las flechas siguen de largo.
  - Se escribe con Enter o escribiendo directo (reemplaza lo que había, como en Excel). Con Tab o con el mouse se
    entra ya escribiendo.
  - Escribiendo, ← y → mueven la rayita. En una caja de un renglón, ↑ y ↓ salen y el cursor sigue; en una de varios
    renglones mueven la rayita, y se sale con Tab.
  - Una caja con una lista abierta debajo (el buscador) usa ↑, ↓ y Enter para la lista, como hoy.
  - Enter, escribiendo, confirma como hoy.
- **RF-TE-08** `[SI?]` **Tab** va de caja en caja y se detiene una vez en cada zona sin cajas; Mayús + Tab vuelve.
  Dentro de una ventana, no sale de ella. → Q-128
- **RF-TE-09** `[SI?]` **Esc** cierra la ventana de más arriba, como hoy, aunque se esté escribiendo. Sin ventanas
  abiertas, deja de escribir y el cursor queda sobre la caja, con lo escrito. No borra ni descarta nada.
- **RF-TE-10** `[SI?]` **Ventanas:** al abrirse una, el cursor entra: a su primera caja, a la opción elegida si es una
  lista, al día elegido si es el calendario y, si pide confirmar algo delicado (RF-TE-20), al botón que **no** lo
  hace. No sale mientras está abierta. Al cerrarse, vuelve a lo que la abrió o, si ya no está, a lo más cercano.
- **RF-TE-11** `[OK?]` **Los avisos de abajo** («Deshacer», «Reintentar») se alcanzan con las flechas, y no se van
  mientras el cursor está encima.
- **RF-TE-12** `[SI?]` **Dónde empieza:** si la pantalla abre con una caja lista para escribir, ahí. Si no, la primera
  flecha muestra el cursor en lo primero del contenido, sin moverlo ni elegir. Tras un clic, sigue desde lo tocado.
- **RF-TE-13** `[SI?]` **Cuándo se ve:** aparece con la primera flecha o Tab y se esconde al hacer clic. Se distingue
  de la caja donde se escribe por la **forma**, no solo por el color; con contraste suficiente en los dos modos y las
  cuatro paletas. Nunca queda fuera de la vista ni tapado por una franja fija: la pantalla se corre sola lo justo.
- **RF-TE-14** `[SI?]` **Nunca se pierde.** Si lo que tenía el cursor desaparece (se borró el renglón, otra persona lo
  cambió), pasa a lo que quedó en su lugar. Si la lista se reordena, sigue a su renglón. Al traer más renglones («Ver
  más antiguas»), va al primero de los nuevos.
- **RF-TE-15** `[SI?]` **Lo que ya usa las teclas las conserva:**
  - el dibujo de Procesos (RF-PN-18): dentro del dibujo, las flechas, Tab, las letras y Ctrl son suyas; se entra con
    Enter y se sale con Esc;
  - Inventario: los números y la coma escriben la cantidad. Enter la guarda solo si el cursor no está sobre otra cosa.
- **RF-TE-16** `[SI?]` **Una tecla apretada de más no repite la acción:** mantener Enter o la barra hace la acción una
  sola vez. Las flechas sí se repiten.
- **RF-TE-17** `[OK?]` **Un lector de códigos que escribe como teclado no aprieta botones:** un Enter que llega pegado a
  otros caracteres (menos de 50 ms, más rápido que una persona) no activa lo que está bajo el cursor. Dentro de una
  caja, funciona como hoy. El MVP escanea con la cámara (RF-VE-01): protege si se suma un lector de mano.
- **RF-TE-18** `[OK?]` **Lectores de pantalla:** lo que está bajo el cursor se anuncia con su nombre, su tipo y su
  estado, porque es el foco real. Cuando el lector usa las flechas para leer la página, manda el lector; Tab, Enter y
  Esc siguen andando.

## Atajos

- **RF-TE-19** `[SI?]` **Cada acción de la aplicación está en la lista de atajos,** agrupada por pantalla, con una
  tecla de fábrica las más usadas y «Sin tecla» las demás, para ponerle una. Hace lo mismo que su botón, con sus
  mismos avisos y su «Deshacer». La lista propuesta:
  [analisis/teclado.md](../analisis/teclado.md#lista-de-atajos-propuesta).
- **RF-TE-20** `[SI?]` **Nada delicado con una sola tecla.** Es delicado lo que cobra, borra, anula, cancela, bloquea,
  manda, suma al stock, cambia parámetros o da y quita acceso. Su atajo **lleva el cursor a su botón**, y Enter lo
  hace. Lo que solo abre una ventana la abre. Con la tecla apretada de más, el Enter no cuenta (RF-TE-16). → Q-131
- **RF-TE-21** `[SI?]` **Qué teclas se pueden usar:** Alt + una letra (menos D, E y F, que son de Chrome), Alt + un
  número de la fila de arriba, F2, F4, F8 y F9. Ninguna escribe en una caja, así que valen también mientras se
  escribe. **AltGr no es Alt:** escribir @, #, € o \ nunca dispara un atajo. Una combinación que no se puede usar se
  rechaza diciendo por qué. → Q-130
- **RF-TE-22** `[SI?]` **Sin choques:** una tecla se repite solo en pantallas distintas. Las del menú y las generales
  valen en todas, así que no se repiten en ninguna. Al elegir una ocupada, dice de quién es y ofrece cambiarla: la otra
  queda «Sin tecla».
- **RF-TE-23** `[SI?]` **Con una ventana abierta** valen solo los atajos de esa ventana (F9 es su botón principal) y
  «Ver los atajos». Los de la pantalla de atrás y los del menú esperan.
- **RF-TE-24** `[SI?]` **Son de cada persona,** guardados con sus preferencias (RF-CF-01): la siguen a cualquier
  computadora. Se guarda solo lo que cambió. Cambiarlos no pide permiso. → Q-129
- **RF-TE-25** `[SI?]` **Permisos:** un atajo de algo que la persona no puede hacer no hace nada y no aparece en la
  lista (RF-US-22). El permiso lo decide el servidor, como siempre. Un cambio de poder pide su confirmación con la
  huella (RF-US-29) igual que desde el botón: ningún atajo confirma ni la saltea, y esas acciones vienen «Sin tecla».
- **RF-TE-26** `[SI?]` **Pantalla «Atajos de teclado»,** desde Configuración, solo en la computadora: la lista por
  pantalla, con buscador. Se elige una acción, se aprieta la tecla nueva y queda guardada al momento. Se puede dejar
  «Sin tecla», volver una a la de fábrica o volver todas, con «Deshacer». Un interruptor los apaga todos.
- **RF-TE-27** `[OK?]` **Cómo se descubren:** Alt + H muestra los de la pantalla abierta, y el nombre que aparece al
  pasar el mouse por un botón dice su tecla. Los botones no llevan letras a la vista.
- **RF-TE-28** `[OK?]` **Cuando cambia la aplicación:** una acción nueva cuya tecla de fábrica ya usa la persona
  aparece «Sin tecla»: gana lo que eligió la persona. Una tecla guardada de una acción que ya no existe se ignora.

## Para quien construye

- **RF-TE-29** `[SI]` **En su propio módulo, para reutilizarlo en otras aplicaciones** (pedido del responsable). El
  teclado vive en `src/modules/`, no sabe nada de Ferrebress y otro proyecto lo copia leyendo solo su carpeta y su
  README. `[OK?]` Son **dos módulos**, `arrow-cursor` y `shortcuts`: cada uno sirve solo y ninguno necesita al otro.
- **RF-TE-30** `[SI?]` **Límite:** el módulo hace; la aplicación le pasa lo suyo.

  | | Hace el módulo | Le pasa la aplicación |
  |---|---|---|
  | `arrow-cursor` | Encontrar dónde pararse, moverse, zonas, escribir o recorrer, Tab, ventanas, repetición, lector de códigos, mostrar y esconder, correr la pantalla | Cuándo está prendido (la computadora), qué es una zona si el HTML no lo dice, qué parte maneja sus propias teclas, y el aspecto (variables CSS) |
  | `shortcuts` | Registro de acciones, leer y escribir teclas, AltGr, teclas prohibidas, choques, qué vale en cada pantalla y ventana, llevar al botón de lo delicado, y las piezas de la lista y del panel | Las acciones (id, nombre, grupo, tecla de fábrica, si es delicada, qué hace), cuáles puede hacer la persona, qué pantalla está abierta, leer y guardar lo elegido, los textos y el aspecto (variables CSS) |
- **RF-TE-31** `[SI?]` **Quién importa a quién:** los dos módulos se importan solo a sí mismos; ni Ferrebress, ni otro
  módulo, ni el uno al otro. `ui-kit` no los importa y ellos no importan `ui-kit`: se entienden por el HTML estándar
  (`button`, `role`, `aria-*`, `disabled`, `inert`) y atributos `data-*` del módulo. Solo las pantallas de la
  aplicación los juntan. Lo verifica ESLint, como en los demás módulos.
- **RF-TE-32** `[SI?]` **Sirven sin Preact y con HTML común.** El motor de los dos es TypeScript del navegador, sin
  librerías. Solo las piezas de pantalla de `shortcuts` usan Preact, en una carpeta aparte y opcional: quien no lo usa
  arma su lista con las funciones del motor.
- **RF-TE-33** `[SI?]` **Sin servidor ni almacenamiento propios.** `shortcuts` recibe dos funciones, leer y guardar, y
  trae en `shared/` la forma de los datos y su revisión con `valibot`, para la ruta de la aplicación. `arrow-cursor`
  no guarda nada.
- **RF-TE-34** `[SI?]` **README y pruebas propias:** cada README, para el agente de otro proyecto, trae un ejemplo
  mínimo que funciona fuera de Ferrebress. Las pruebas del módulo corren con una aplicación inventada: las reglas en
  Node, al 100 %, y el recorrido en una página de HTML común, sin `ui-kit`.
- **RF-TE-35** `[SI?]` **No pesa al abrir:** los dos se cargan después de la primera pantalla, y la lista de atajos al
  abrirla. Supuestos por medir (RNF-20): la primera carga crece < 1 KB gzip; `js.arrowCursor` < 8 KB; `js.shortcuts` <
  5 KB.
- **RF-TE-36** `[SI?]` **Nada queda afuera sin decirlo:** una prueba recorre cada pantalla y falla si algo que se toca
  con el mouse no se alcanza con las flechas, y otra si una acción de la lista no existe o su tecla de fábrica choca.

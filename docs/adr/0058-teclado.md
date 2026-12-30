# ADR-0058 — Teclado: módulos reutilizables `src/modules/keyboard-navigation/` (las flechas) y `src/modules/shortcuts/` (los atajos)

- **Estado:** Aceptado (diseño)
- **Fecha:** 2026-12-28
- **Requerimientos relacionados:** RF-TE-01 a RF-TE-44, CU-24; RF-CF-01, RF-US-22, RF-US-29, RF-US-31, RF-PN-18;
  RNF-06, RNF-09, RNF-12, RNF-20, RNF-28, RNF-30; ADR-0006, ADR-0014, ADR-0022, ADR-0028, ADR-0031, ADR-0046,
  ADR-0047, ADR-0050, ADR-0051, ADR-0052, ADR-0055

## Contexto
- El responsable decidió: las flechas mueven una marca aparte por todo lo que se toca, también por las cajas, donde el cursor entra solo con Enter o Tab; Tab va de caja en caja, y donde no hay ninguna es el del navegador; los atajos son Alt y una letra, de cada persona, y hacen lo mismo que un
  clic; todo en módulos propios, sobre `packages/keyboard`, de su aplicación anterior.
- La base son 898 líneas sin librerías, con 72 pruebas y el 100 % de cobertura, y pesa 4,0 KB gzip. Con las pantallas de
  hoy ya recorre renglones y menú. También tiene defectos medidos: un Enter puede hacer dos cosas (abrir un renglón y
  cobrar) y una tecla mantenida repite ([analisis/teclado.md](../analisis/teclado.md)).
- El teclado es un `client/` puro: no hay nada que decida el servidor, salvo guardar lo que cada persona eligió.
- Supuesto de RNF-20: `js.keyboard` < 12 KB gzip los dos módulos juntos (con 8 no entra que las flechas lleguen a cada
  control de cada pantalla; viene aparte y no cambia la primera carga). La primera carga crece 1,1 KB, medido (86,2 de
  100). Se estimaba < 1 KB; revisado, no pide cambios, porque queda dentro del tope de RNF-12.

## Alternativas consideradas

| Tema | Opción | A favor | En contra |
|---|---|---|---|
| Cuántos módulos | **Dos, sin importarse** | Cada uno sirve solo; la aplicación los junta en un archivo | Dos README |
| | Uno, como la base | Un solo lugar | Quien quiere uno copia los dos |
| Cómo sabe un atajo qué hacer | **Una tabla de datos y un atributo en el botón** (`data-shortcut="sell.charge"`): el atajo toca ese botón | «Lo mismo que un clic» sale solo: sin permiso no hay botón, apagado no hace nada, y la letra se dibuja sobre él; la tabla no tiene funciones y se cambia sola | Lo que no tiene botón necesita su función |
| | Comandos sobre el modelo de cada pantalla, como la base | No depende del dibujo | Repite en cada pantalla el permiso, el apagado y la espera que ya sabe el botón; 60 funciones; hay que decir aparte dónde va la letra |
| Cómo se mueve la marca | **Por lo que se ve: renglones de pantalla en el orden de la página, y al costado lo más cercano** | Llega a todo, sin marcar cada pantalla; una prueba lo exige; se adivina mirando | Depende del dibujo: se prueba en un navegador de verdad |
| | Solo por cercanía en el dibujo | Más simple | Deja controles sin camino: probado, en 6 de 30 pantallas |
| | Una lista de paradas por pantalla | Se controla cada paso | Cada pantalla nueva hay que acordarse de hacerla |
| Quién dibuja la marca | **El módulo: un recuadro fijo sobre lo marcado, con variables CSS** | Se desliza de un lugar a otro; no toca el HTML de la aplicación; igual en tablas, listas y menú | Hay que seguirla cuando algo se desplaza o cambia de tamaño |
| | Una clase en lo marcado, como la base | Más simple | No se desliza; un renglón de tabla no acepta bordes redondeados |
| Quién dibuja «Otras cosas» y las letras | **La aplicación, con lo que le pasa el módulo** | Usa sus piezas y su estilo | Un archivo más del anfitrión |
| Cómo se entera un lector de pantalla | **`aria-activedescendant` desde la caja a su lista, y una región de avisos para lo demás** | Lo estándar donde la norma lo permite | Dos caminos |
| | Mover el foco real | Un solo camino | Saca el cursor de la caja: contra lo decidido |
| Dónde se guardan las teclas | **Una tabla de Ferrebress, `user_shortcut`** | Una fila por tecla cambiada; borrar la fila es volver a la de fábrica | Una migración |
| | Una columna JSON en `user_preference` | Sin tabla nueva | La auditoría mostraría un texto ilegible; dos guardados distintos pisan la misma fila |
| | Una parte `server/` del módulo | Lista para copiar | Sin un segundo uso hoy (12.4) |
| Traer el código | **Copiarlo a los dos módulos y adaptarlo, con sus pruebas** | Se cumplen las convenciones; sin dependencia entre repositorios | Los dos quedan separados: un arreglo en uno no llega al otro |
| | Usarlo como paquete | Un solo código | Otro repositorio en el build; sus defectos vienen con él |

## Decisión

### 1. Los módulos
```
src/modules/keyboard-navigation/
  README.md
  client/  browser TypeScript, no framework
    startNavigation   the only entry: listens to the keys and returns what the host calls
    marks, stops, places, zones      what is marked; what there is to mark; where it is drawn; where each arrow goes
    cursor, mainBox                  the cursor into a marked box and out of it; into a screen's main box
    boxes, layers, start             when an arrow is the text's; the window on top; where the mark starts by itself
    tabBoxes, tabInside              Tab from box to box and to the main button; without boxes, round inside a window
    oneAction, windows               a held key acts once; the cursor goes in and back
    markBox, markFrame, mark.css     the box drawn over what is marked, following scroll and changes
    announce, keepMark               what a screen reader hears; the row left in the place of one that goes
    menuLetters, moreOf              the menu and its letters; the actions of the marked row
src/modules/shortcuts/
  README.md
  shared/  plain TypeScript, valibot
    types             ShortcutAction, ShortcutPlace, Choice
    combo             normalizeCombo, comboOf
    allowed           whyNotAllowed(combo): "browser" | "navigation" | "shape" | null
    keymap            resolveKeymap(table, choices)
    swapKeys          clashOf, swapKeys(table, choices, asked)
    choicesSchema     what the host's route receives, with its limits
  client/  browser TypeScript, no framework
    startShortcuts    the only entry
    captureKey        waits for the new key, for the host's screen
```

### 2. Contrato de `keyboard-navigation`
```ts
interface NavigationSetup {
  isOn: () => boolean;                       // Ferrebress: the computer's view
  say: (name: string, at: number, count: number) => string;   // «Clientes, 5 de 15»
  onMenu: (isIn: boolean) => void;           // the menu shows its letters, and «Más» opens
  // «Otras cosas»: the host draws it as a [role=menu], and closes it with Esc or once one is chosen.
  // moreItems(buttons) gives each its name and its letter; it is loaded with what draws them.
  mainButton: string;                        // selector of the main buttons: Tab goes there after the last box
  drawMore: (more: { row: HTMLElement | null; near: HTMLElement; buttons: HTMLElement[] }) => void;
}
interface MoreItem { name: string; letter: string; isOn: boolean; isDanger: boolean; run: () => void }
startNavigation(setup) → { stop(): void; toMenu(): void; openMore(): void; toMainBox(): void; marked(): HTMLElement | null }
```
Lo que lee del HTML, además de `role`, `aria-*`, `disabled` e `inert`:

| Atributo | Qué dice |
|---|---|
| `data-mark` | Un renglón: una parada, con sus botones adentro. Con `data-mark="columns"`, las tarjetas de un tablero: ↑ y ↓ se quedan en la columna. Con `data-mark="grid"`, los días de un calendario, adentro de `data-mark-grid` |
| `data-mark-whole` | Un renglón que es una sola cosa: lo que tiene está también en lo que abre Enter |
| `data-mark-start` | Donde empieza la marca, sola, cuando aparece: lo que falta elegir, o el botón de una ventana |
| `data-help` | Un «?»: bajando se saltea |
| `data-field` | Lo que dibuja el borde de una caja con algo más adentro (un ícono, una unidad): la marca lo rodea |
| `data-steps` | Una cantidad con «−» y «+»: alcanza con su caja |
| `data-mark-main` | Dentro de lo marcado, lo que toca Enter (el nombre del producto); si no hay, lo marcado mismo |
| `data-letters`, `data-key` | El menú y la letra sola de cada opción |
| `data-tabs` | Un grupo de pestañas: las de la sección (`role="tab"`) o las de adentro de la pantalla (`role="radio"`) |
| `data-cancel` | En una ventana que pregunta, el botón que no lo hace: ahí empieza el cursor |
| `data-main-box` | La caja principal de una pantalla: el cursor entra al abrirse (`toMainBox`) |
| `data-own-keys` | Una parte que usa sus propias teclas (el dibujo de Procesos); Esc sale de ella |
| `data-more` | Un botón o una caja del renglón o de la cabecera que va en «Otras cosas»; con texto, ese es su nombre ahí |
| `data-more-rows` | Un botón que trae más renglones: con el teclado, la marca va al primero de los nuevos |
| `data-danger` | Con `data-more`, borra o quita algo. En un botón principal, cobra, borra o cierra: Tab llega solo cuando ya se escribió algo ahí |

- **Enter es de uno solo:** con algo marcado, el módulo frena el del navegador. Tab, un clic o escribir sacan la marca.
- **Esc:** el que saca el cursor de una caja lo toma el módulo, antes de que la aplicación cierre su ventana (escucha en
  el elemento raíz; las ventanas, en el documento). Una caja con su lista o su calendario abierto lo dice con
  `aria-expanded="true"` y lo conserva. El módulo no actúa sobre una tecla que ya se usó.
- **Un solo temporizador** (RNF-28), de 50 ms y de una vez: una letra sola del menú o de «Otras cosas» espera ese
  momento, porque la primera de un lector de códigos es igual a la de una persona y solo la siguiente lo dice. Lo demás
  sale de comparar la hora de dos teclas. La marca sigue a su elemento con
  los eventos de desplazamiento, de tamaño y de fin de animación, y con `MutationObserver`.

### 3. Contrato de `shortcuts`
```ts
interface ShortcutAction {
  id: string;                 // "sell.charge": its button has data-shortcut="sell.charge"
  name: string;               // what the list says
  keys: string | null;        // "Alt+P"; null: «Sin tecla»
  isOfRow?: boolean;          // its button is looked for in the row
  isInARow?: boolean;         // done on one row after another on purpose: only a double tap is one too many
  isHarmless?: boolean;       // pressed twice by mistake it breaks nothing: it never waits
  isToButton?: boolean;       // no undo nor confirmation: the cursor goes to the button, Enter does it
  run?: () => void;           // only what has no button (go to the menu, «Otras cosas», undo)
}
interface ShortcutPlace { id: string; name: string; actions: ShortcutAction[] }   // "app": everywhere
interface ShortcutsSetup {
  isOn: () => boolean;
  table: ShortcutPlace[];
  choices: Choice[];                         // { action, keys | null }: only what the person changed
  place: () => string;                       // the screen that is open
  row: () => Element | null;                 // Ferrebress: marked, with the cursor, open, or the last one added
  showKeys: (keys: { button: Element; keys: string }[]) => void;   // Alt is down; []: it is up
}
startShortcuts(setup) → stop()
```
- El atajo busca su botón a la vista en la ventana de arriba: una caja recibe el cursor; un botón, el clic. Sin botón,
  apagado o guardando (`aria-busy`), no hace nada. Una ventana que se está cerrando (`inert`) ya no cuenta.
- **Dos veces por error es una** (`onePress.ts`, con todos los números). Solo frena clics: lo que mueve el cursor,
  «Deshacer», el menú y las pestañas pasan siempre. Después de un atajo, una pantalla o una ventana que aparece no recibe
  clics por 600 ms, contados desde que está, aunque tarde en llegar. La misma tecla espera 600 ms, o 250 ms si saca
  renglones (`isInARow`): pagar o cancelar dos seguidos por error es peor que esperar. Escribir, hacer clic con el mouse o apretar Enter termina la espera.
- **Antes del clic** saca el cursor de la caja y lo devuelve: la caja guarda lo escrito una vez, como con el mouse.
- **En una ventana,** Alt + P toca su botón `data-shortcut="window.main"`. Si ese botón es la única protección, lleva
  además `data-shortcut-ask` y solo recibe el cursor. También lo lleva «Cerrar la caja», que tiene «Deshacer».
- `captureKey(onKey)` apaga los atajos mientras se espera una tecla y devuelve la combinación o por qué no se puede.
- **La tabla es una sola:** `src/frontend/domain/Shortcuts/keyTable.ts` (la parte de Administración, en `administrationKeys.ts`, al lado), con las teclas de fábrica y el permiso que pide
  cada acción (`needs`); `myKeyTable` deja solo lo que la persona puede hacer. De ella salen las letras sobre los
  botones, la lista de Configuración y el nombre de cada acción en Actividad. Lo que diga la prueba en la notebook del
  local cambia solo esos archivos. Las letras del menú son el `key` de cada sección de `app/menu.ts`.

### 4. Lo que pone Ferrebress
- **Un solo archivo que junta los dos módulos,** `src/frontend/app/keyboard/startKeyboard.ts`: prende la navegación y
  los atajos, y conecta «Ir al menú» y «Otras cosas» con `toMenu()` y `openMore()`. Se baja aparte después de la
  primera pantalla, como `preloadScreens`, y solo en la vista de computadora.
- **Las piezas de `ui-kit`** suman los atributos: `SideItem`, `FrameTabs`, `TableRow`, `ListItem`, `StepRow`,
  `BoardCard`, `MenuList` y `CalendarDays`. `Button`, `CircleButton`, `SearchField`, `Input` y `Stepper` aceptan
  `shortcut`, que es solo el atributo. El kit no importa los módulos: sin ellos, los atributos no hacen nada.
- **Los renglones que abren algo** tienen un botón con su nombre, así los alcanza también un lector de pantalla.
- **La marca y las letras** usan la tinta de la paleta (`--ink`), que no es el color del foco (`--brand`), ni el de lo
  abierto (`--brand-soft`), ni el de la acción. Contra los fondos donde aparecen, el contraste es de 11 a 1 o más en
  las cuatro paletas y los dos modos. La marca es un recuadro con una punta; el foco, un borde fino sin punta.
- **Las animaciones** (deslizar la marca, aparecer las letras) siguen el ajuste de movimiento (ADR-0014).

### 5. Lo que elige cada persona
- **Tabla `user_shortcut`:** `user_id`, `action`, `keys` (nulo: «Sin tecla»), `updated_at`; clave (`user_id`,
  `action`). La crea una migración de `settings`. Al quitar la cuenta se borra con sus preferencias.
- **Rutas,** junto a las preferencias, con `allow.signedIn`: `GET /api/settings/shortcuts` y `POST
  /api/settings/shortcuts`, que recibe la lista entera de lo cambiado y la reemplaza en una transacción. «Deshacer»
  manda la lista anterior.
- **El servidor revisa** con `choicesSchema`: hasta 100 teclas, ids de hasta 60 letras con la forma `lugar.accion`, y
  cada combinación con `whyNotAllowed`. La cuenta sale de la sesión, nunca del pedido. Una acción que no existe se
  guarda y la pantalla la ignora: el servidor no conoce la tabla. Si la cuenta se quitó mientras el pedido llegaba, no
  se guarda nada (401 `account_removed`, `lockAccount`).
- **Tope:** `securityLimits.savesPerAccountHour` (120 por cuenta y hora, las preferencias aparte); pasado, 429 (RNF-30).
- **Auditoría:** `settings.shortcutsChanged`, «Cambió sus atajos de teclado»: un solo cambio por guardado, con el antes y
  el después de cada tecla distinta (`asFields`, ADR-0050 §4).
- **Lo que la persona cambia gana siempre:** una respuesta del servidor pedida antes del cambio, o con un cambio todavía
  sin guardar, no lo pisa (`takeShortcuts`). Los guardados salen de a uno, cada uno con la lista entera.
- **En el dispositivo** queda una copia (`localValue`) para tenerlas desde el arranque y sin conexión; se borra con
  las demás al cambiar de cuenta (RF-US-31).

### 6. Reglas
- `keyboard-navigation` y `shortcuts` no importan nada fuera de su carpeta, salvo `valibot` en `shortcuts/shared/`.
  Sus README no declaran «Depends on». ESLint ya lo controla por módulo; la regla de «`client/` sin framework» de
  `anomalies` pasa a una lista con los tres.
- Solo `src/frontend/app/keyboard/` importa los `client/` de los dos, y la pantalla «Atajos de teclado», `captureKey`; el backend, solo `shortcuts/shared/`.
- Fuera de los módulos no se escuchan teclas de toda la página. Hay dos excepciones, que respetan una tecla ya usada:
  `useCountKeys` y el Ctrl + F de una planilla abierta (ADR-0059 §5).

### 7. Cómo viene el código
1. Copia de `packages/keyboard` a los dos módulos, con sus pruebas, nombres y comentarios en inglés.
2. Se separa lo compartido: `layers` queda en `keyboard-navigation` y `combo` en `shortcuts`.
3. Se corrigen los defectos medidos, cada uno con la prueba que lo muestra: Enter doble, tecla mantenida, lector de
   códigos, Tab en una ventana.
4. Se reemplaza lo que cambia: los comandos por la tabla y `data-shortcut`; la clase por el recuadro; las teclas que se
   pueden elegir.
5. Se saca lo que no se usa: `data-default`, `data-slash`, `data-page`, `data-arrows`, `data-card` y `data-dots`, y la
   dependencia de Preact que declara sin usar.

### 8. Pruebas
| Dónde | Qué |
|---|---|
| Los dos módulos, `.ts` al 100 % | Las de la base, adaptadas, y las de cada RF-TE; con una aplicación inventada |
| Entorno | `happy-dom` (MIT), librería nueva solo de desarrollo, en un PR propio (Constitución 8.6); solo para estos módulos |
| Una página de HTML común, con Playwright | El ejemplo del README, sin `ui-kit` ni Preact |
| `keyTable.test.ts` | Hasta ocho letras por pantalla, sin choques, sin teclas prohibidas |
| Recorridos | Cada pantalla solo con el teclado; todo lo que se toca se alcanza; cada id de la tabla tiene su botón |
| Visuales | La marca, las letras, «Otras cosas» y «Atajos de teclado», en los dos modos |

`pnpm size` mide `js.keyboard` (los dos módulos y lo que los une) y falla si pasa de 12 KB o si entra en la primera
carga. Lo que dibuja Ferrebress, la lista de «Otras cosas» y las letras sobre los botones, no es de los módulos: viene
aparte (`js.keyboardDrawings`, menos de 2 KB) con la primera tecla que se aprieta. Así quien usa solo el mouse no lo
baja, y está listo cuando hace falta.

### 9. Dependencias y licencias
Ninguna en producción: `valibot` (MIT) ya está. `happy-dom` (MIT) es de desarrollo. La base es del responsable.

## Justificación
- **Seguridad:** el teclado solo toca botones que la persona ya ve; los permisos y la huella los decide el servidor,
  como siempre. Lo que llega de los atajos es poco, propio y acotado.
- **Batería y datos:** nada corre sin una tecla; menos de 12 KB, una vez, y solo en la computadora.
- **Código para agentes:** la tabla es un archivo de datos; una tecla se cambia en una línea y un atajo se suma con un
  atributo.
- **KISS:** el atributo aprovecha lo que el botón ya sabe, en lugar de repetirlo en sesenta comandos.
- **Reutilización:** cada módulo se copia solo; en HTML común alcanza con los atributos.

## Lo que se pierde
- El módulo y la aplicación anterior quedan separados.
- Una acción sin botón a la vista (dentro de un menú cerrado) no tiene atajo si no trae su `run`.
- Los atributos son un contrato que TypeScript no controla: lo cuidan los recorridos.
- `happy-dom` no es un navegador: lo que depende del dibujo se prueba con Playwright.
- Con un lector de pantalla, la marca del menú se anuncia por una región de avisos, no como foco.

## Se revisa si
- `js.keyboard` pasa de 12 KB, o el teclado suma a la primera carga bastante más de los 1,1 KB medidos.
- La prueba en la notebook del local muestra que Alt y una letra no llega a la página.
- Un segundo proyecto pide guardar las teclas igual: ahí se justifica una parte `server/`.
- Chrome trae un recorrido con flechas que cubra la página entera.

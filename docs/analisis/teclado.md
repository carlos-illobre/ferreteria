# Teclado: lo relevado, alternativas y lista de atajos

Análisis de las ampliaciones 3 y 4 ([ampliaciones.md](../plan/ampliaciones.md)). Sostiene los requisitos de
[teclado.md](../requerimientos/teclado.md) y CU-24. **Borrador:** nada está decidido; al aprobarse, las alternativas
pasan a un ADR y este documento se borra.

## 1. Cómo está hoy

Relevado en la aplicación (datos inventados, 1366 × 768, 23 pantallas) y en el código:

| Qué | Hallazgo |
|---|---|
| Llegar a «Cobrar» con Tab | 80 veces, con cuatro productos en la venta |
| Renglones que se abren con un clic | No se alcanzan con el teclado en Vender, Planillas, Productos, Historial, Ventas y Clientes (`TableRow`). En Historial, Ventas y Clientes el renglón no tiene ningún otro control adentro: su detalle **solo se abre con el mouse** |
| Ventanas | Tab se escapa a lo de atrás (12 veces desde «Agregar un cliente» llega al menú). Esc cierra la de arriba |
| Listas desplegables | Al abrirlas, el foco queda en el botón y las flechas no hacen nada |
| Mantener Enter | Repite: sobre «Más», ocho repeticiones llevan la cantidad de 1 a 9 |
| Lector de códigos que escribe | Con el foco en «Cobrar», una ráfaga de 13 números y Enter **cobra la venta** |
| Atajos con Alt | **No existe ninguno.** La letra `key` de cada sección (`app/menu.ts`) no la lee nadie |

**Dónde las flechas ya significan algo:**

| Lugar | Hoy | Con el cursor |
|---|---|---|
| Cajas de texto | Mueven la rayita | Igual al escribir; ↑ ↓ salen de una caja de un renglón |
| Cajas numéricas | Son de texto: ↑ ↓ no cambian el número | Igual que las demás |
| Buscador y producto de la venta en papel, con la lista abierta | ↑ ↓ recorren, Enter elige | Igual |
| Campo de fecha | ↓, Enter o la barra abren el calendario | ↓ sigue de largo; Enter y la barra abren |
| Calendario | Nada: cada día es una parada de Tab | Día, semana y mes |
| Paletas de colores | Cambian la paleta al pasar | Pasan sin cambiar; Enter elige |
| Pestañas, opciones y filtros | Nada | Pasan sin cambiar; Enter elige |
| Dibujo de Procesos | Mueven el elemento 10 px; Tab recorre los elementos; T, X, P y F agregan | Igual, dentro del dibujo |
| Inventario | Números, coma, Retroceso y Enter escuchados en toda la página | Igual; Enter con algo bajo el cursor es de eso |
| Zonas con desplazamiento | Lo corren si tienen el foco | El cursor las corre al avanzar |

No hay deslizadores ni listas virtuales: lo largo llega en páginas («Ver más antiguas»).

**Piezas por adaptar:** `TableRow` y `StepRow` (se tocan pero no responden al teclado), `ListItem` (responde a Enter y
no a la barra), `PalettePicker`, `DateField`, `CalendarDays`, `MenuList`, `Dialog`, `Popover`, `Drawer`, `Page` y
`ToastStack` en `ui-kit`, y `useCountKeys`. Son cambios de HTML estándar: sirven también sin el cursor.

## 2. Alternativas del cursor (tabla para el ADR)

| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Qué es el segundo cursor | **A. El foco real, movido con las flechas, con otro aspecto** (recomendada) | El lector de pantalla lo anuncia solo; Enter, la barra y el desplazamiento son los del navegador; nunca hay dos lugares activos; anda con cualquier HTML | No se puede escribir en una caja y a la vez tener el cursor en otro lado |
| | B. Un cursor dibujado aparte, con el foco quieto | Son dos focos de verdad: se escribe en el buscador mientras el cursor espera en «Cobrar» | **Invisible para un lector de pantalla:** `aria-activedescendant` solo vale dentro de un mismo componente, no para la página entera; Enter tiene dos dueños (en Inventario guarda el conteo, en una caja confirma); un lector de códigos escribe en un lugar y el Enter cae en otro; hay que rehacer a mano desplazamiento, activación y estados |
| Cómo se mueve | **Por cercanía dentro de la zona, y al borde a la zona vecina** (recomendada) | Se ve y se entiende sin aprender nada; en las grillas respeta la columna | Dos lugares a medio alinear pueden sorprender: se prueba pantalla por pantalla |
| | Solo por cercanía | Más simple | Salta de un renglón a la tarjeta de al lado sin querer |
| | Solo en orden (anterior y siguiente) | Previsible | No es «usar las flechas»: → y ↓ hacen lo mismo |
| Qué lo mueve | **Código propio** (recomendada) | Chico; escribe, recorre, ventanas y zonas en un solo lugar; sin dependencias | Hay que escribir y probar la geometría |
| | Librerías de navegación espacial (`@noriginmedia/norigin-spatial-navigation` 3.4, MIT; `spatial-navigation-polyfill` 1.3, MIT; `js-spatial-navigation` 1.0, MPL-2.0) | Geometría lista | La primera pide declarar cada componente; las otras no se publican desde 2022; ninguna resuelve cajas, ventanas ni lector de códigos |
| | `focusgroup` de Chrome (150, según su anuncio) o navegación espacial de CSS | Lo hace el navegador | `focusgroup` resuelve cada componente, no la página; la de CSS es un borrador de 2019 y pide un modo especial |
| Tab | **De caja en caja, y una parada por zona sin cajas** (recomendada) | Vender pasa de 80 a unas 10 paradas (estimado); es la regla estándar de los componentes compuestos; nada queda sin alcanzar | No es exactamente «solo cajas» |
| | Solo cajas de texto | Lo pedido, al pie de la letra | Trece de las 23 pantallas no tienen ninguna caja: Tab no haría nada o saldría de la página; rompe lo que espera quien usa un lector de pantalla |
| | Como hoy, por todo | Nada que hacer | 80 veces hasta «Cobrar» |

**Accesibilidad, sin adornos.** Con la A, la computadora queda mejor que hoy para quien no usa mouse o usa un lector
de pantalla (renglones alcanzables, ventanas que retienen el foco). Dos límites:
- En el modo de lectura de un lector de pantalla (NVDA), las flechas son del lector y no llegan a la página. Esa
  persona recorre como en cualquier sitio. Poner `role="application"` a toda la página las recuperaría, pero le
  quitaría la lectura: no se hace.
- Lo apagado no recibe el cursor, así que no se descubre con el teclado; las pantallas ya dicen con texto por qué algo
  no se puede.

No se probó con un lector de pantalla: es parte de la construcción. RNF-09 no pide más de lo que hoy hay.

## 3. Alternativas de los atajos (tabla para el ADR)

| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| De quién son | **De cada persona** (recomendada) | Como las demás preferencias; nadie le cambia las teclas a otro | Dos personas en la misma computadora pueden tener teclas distintas |
| | De todo el local | Se enseñan una vez | Pide un permiso y a alguien que decida; un cambio desacomoda a todos |
| Qué teclas | **Alt + letra o número, y F2, F4, F8 y F9** (recomendada) | Valen mientras se escribe; no chocan con Chrome; un lector de códigos no las manda | Pocas: por pantalla quedan unas once; en algunas notebooks las F piden Fn |
| | Una letra sola | Lo más rápido | Se mezcla con escribir, con el lector de códigos y con los de pantalla; WCAG 2.1.4 pide poder apagarlas |
| | Ctrl + letra | Conocidas | Chrome no suelta Ctrl + N, T y W; el resto ya significa algo (imprimir, buscar, copiar) |
| | Alt + Mayús + letra | Duplica las combinaciones | Alt + Mayús cambia el idioma del teclado en Windows; Chrome usa A, I, N y T |
| | Dos teclas seguidas (G y después V) | Infinitas | Difícil de recordar; pide un temporizador (RNF-28) |
| Lo delicado | **El atajo lleva al botón y Enter lo hace** (recomendada) | Imposible cobrar o borrar con un roce; se ve qué va a pasar | Una tecla más por venta |
| | Lo hace directo, con «Deshacer» | Más rápido | Un roce cobra; el aviso dura 5 segundos |
| | Pregunta en una ventana | Claro | Es la misma tecla de más, y tapa la pantalla |
| Motor | **Código propio** (recomendada) | Lo difícil (choques, pantallas, permisos, AltGr) no lo trae ninguna | Unas pocas funciones para leer teclas |
| | `tinykeys` 4.0 o `hotkeys-js` 4.1 (MIT) | Leen combinaciones | Resuelven la parte chica |
| Dónde se guardan | **La aplicación, con dos funciones que le pasa al módulo** (recomendada) | El módulo no trae tablas; Ferrebress usa una tabla propia junto a las preferencias | Otro proyecto escribe su ruta (la revisión de los datos viene en `shared/`) |
| | Una parte `server/` del módulo | Lista para copiar | Tabla, migración y ruta para una lista corta, sin un segundo uso hoy (Constitución 12.4) |

**Teclas que no se ofrecen,** y por qué: Alt + D, E y F (barra de direcciones y menú de Chrome); Alt + ← →, Inicio, Tab,
F4, Enter, Esc y la barra (Chrome y Windows); F1, F3, F5, F6, F7, F10, F11 y F12 (Chrome); Alt + números del teclado
numérico (Windows escribe un carácter: Alt + 64 es @); AltGr con cualquiera (Windows la informa como Ctrl + Alt).

**Por verificar a mano en la notebook del local:** que Chrome en Windows entregue cada combinación ofrecida, y si las
F piden Fn. Las pruebas automáticas mandan la tecla directo a la página y no lo detectan.

## 4. Los módulos

| Alternativa | A favor | En contra |
|---|---|---|
| **Dos: `src/modules/arrow-cursor/` y `src/modules/shortcuts/`** (recomendada) | Cada uno sirve solo: un sistema puede querer flechas sin atajos, o atajos sin flechas. No comparten código: el atajo de algo delicado pone el foco en su botón, y el cursor, si está, lo muestra porque es el mismo foco | Dos README |
| Uno, `keyboard`, con dos carpetas | Un solo lugar | Quien quiere uno copia los dos; mezcla dos prioridades y dos auditorías |
| Dentro de `ui-kit` | Las piezas ya están ahí | Obliga a copiar el kit; contradice el pedido de un módulo propio |

```
src/modules/arrow-cursor/
  client/    browser TypeScript, no framework: startArrowCursor(options) → stop()
             areas, spots, nearest (pure geometry), writing, tabOrder, layers, repeat, scannerBurst, scroll, cursor.css
src/modules/shortcuts/
  shared/    plain TypeScript, valibot: ShortcutAction, choicesSchema, keysOf, clashes, allowedKeys
  client/    browser TypeScript, no framework: createShortcuts(setup) → { start, use, list, change, reset, keyOf }
  client/screen/   Preact, optional: ShortcutList, ShortcutPanel; styled by --shortcuts-* variables
```

- **Contrato del cursor:** `startArrowCursor({ isOn, areas?, ownKeys? })`. Reconoce por defecto `nav`, `table`,
  `[role=grid]`, `[role=tablist]`, `[role=radiogroup]`, `[role=menu]`, `[role=dialog]`, `form` y `[data-cursor-area]`.
  `[data-cursor-spot]` suma un lugar que no es un control (un renglón); `[data-cursor-own-keys]` deja las teclas a esa
  parte. Aspecto: `--cursor-*`.
- **Contrato de los atajos:** `createShortcuts({ actions, isAvailable, place, load, save, texts })`. Una acción es `{
  id, name, group, place, keys, isDelicate, run }` o, si es delicada, `button` en lugar de `run`: el botón al que
  lleva.
- **Dependencias:** ninguna en `arrow-cursor`. `shortcuts`: `valibot` (MIT) y, solo en `screen/`, `preact` y
  `@preact/signals` (MIT). Las tres ya están en el proyecto.
- **ESLint:** la regla de cada módulo sale de su README. Se suma que el `client/` de `arrow-cursor` y el de
  `shortcuts` fuera de `screen/` no usan ningún framework, como el de `anomalies`.
- **Seguridad:** el servidor recibe solo pares de id y tecla, con tope de cantidad y de largo, y solo de la propia
  cuenta. La ruta que guarda declara su acción en la auditoría, como la de las preferencias.

**Ejemplo mínimo para los README,** en una página cualquiera:

```html
<nav><button>Notes</button><button>Search</button></nav>
<main>
  <input aria-label="Find" />
  <table><tr data-cursor-spot tabindex="-1"><td>First note</td><td><button id="delete">Delete</button></td></tr></table>
</main>
<script type="module">
  import { startArrowCursor } from "./arrow-cursor/client/startArrowCursor.js";
  import { createShortcuts } from "./shortcuts/client/createShortcuts.js";

  startArrowCursor({ isOn: () => matchMedia("(hover: hover)").matches });

  const byId = (id) => document.getElementById(id);
  createShortcuts({
    actions: [
      { id: "find", name: "Find", group: "Notes", place: "notes", keys: "F2",
        run: () => document.querySelector("input").focus() },
      { id: "delete", name: "Delete", group: "Notes", place: "notes", keys: "Alt+X",
        isDelicate: true, button: () => byId("delete") },
    ],
    isAvailable: () => true,
    place: () => "notes",
    load: () => JSON.parse(localStorage.getItem("keys") ?? "{}"),
    save: (choices) => localStorage.setItem("keys", JSON.stringify(choices)),
  }).start();
</script>
```

## Lista de atajos propuesta

**En todas las pantallas.** Las letras del menú son las que `app/menu.ts` ya trae, salvo Costos fijos: su F es del
menú de Chrome y pasa a T.

| Tecla | Acción | Tecla | Acción |
|---|---|---|---|
| Alt + V | Vender | Alt + Y | Actividad |
| Alt + C | Listas de precios | Alt + P | Procesos |
| Alt + N | Mercadería | Alt + K | Claves de servicios |
| Alt + J | Ventas del día y caja | Alt + G | Configuración |
| Alt + L | Clientes | Alt + B | Sugerencias |
| Alt + T | Costos fijos | Alt + 1 a 4 | Pestañas de la sección, en orden |
| Alt + R | Reportes | Alt + H | Ver los atajos de esta pantalla |
| Alt + A | Anomalías | Alt + Z | «Deshacer» del último aviso |
| Alt + M | Administración | Alt + I | Ocultar o mostrar los importes |
| Alt + O | Roles | Sin tecla | Reportar un error, modo claro u oscuro, minimizar el menú, salir |

**Por pantalla.** F2 es siempre «escribir en el buscador», F8 «escanear» y F9 «lo principal de la pantalla». Quedan
Alt + S, U, W, X, Q, Ñ y F4 para lo demás; X es siempre lo que quita. **(→)** marca lo delicado: lleva al botón y
Enter lo hace. Lo que se hace sobre un renglón vale para el que tiene el cursor.

| Pantalla | F9 | Otros | Sin tecla |
|---|---|---|---|
| Vender | Cobrar (→) | F2 buscar · F8 escanear · Alt + S factura A o B · Alt + U cliente · Alt + W cómo paga · Alt + Q precio a mano · Alt + X sacar el renglón (→) | Cómo sale el total |
| Planillas | Elegir archivo | — | Bajar una planilla |
| Productos | Agregar a la venta | F2 buscar · F8 escanear · Alt + S sumar al pedido · Alt + W ficha completa | Filtros |
| Historial | — | F2 buscar · Alt + S proveedor | Filtros |
| Ficha del producto | Agregar a la venta | Alt + S agregar a un pedido · Alt + U contar · Alt + W ubicación y mínimo · Alt + X dar de baja (abre su ventana) | Asociar otro código |
| Inventario | Guardar y seguir (→) | F2 buscar · F8 escanear · Alt + W ubicación y mínimo · Alt + X dar de baja (abre su ventana) | — |
| Recepción | Sacar la foto; con lo leído, Confirmar y sumar al stock (→) | Alt + S subir un archivo | Ver el pedido |
| Pedidos | Hacer un pedido | Alt + W lista o tablero | Filtros |
| Pedido | Marcar como enviado (→) | F2 buscar · Alt + S recibir mercadería · Alt + X cancelar el pedido (→) | — |
| Facturas | Fotografiar una factura | Alt + S marcar pagada (→) · Alt + W lista o tablero | Filtros |
| Ventas del día y caja | Abrir o cerrar la caja (abre su ventana) | Alt + S ventas en papel · Alt + W ver otro día · Alt + U devolver · Alt + X anular (los dos abren su ventana) | Filtros |
| Clientes | Agregar un cliente | F2 buscar | Filtros |
| Cliente | Cobrar (→) | Alt + S editar los datos · Alt + W venderle algo · Alt + X bloquear (→) | — |
| Costos fijos | Anotar un costo fijo | Alt + S categorías · Alt + W lista o tablero | Filtros |
| Reportes | — | Alt + S ventas o el negocio | Período |
| Anomalías | Marcar revisada (→) | Alt + S ver u ocultar las revisadas | Filtros |
| Administración | Guardar cambios (→) | Alt + X descartar (→) | Copias, correos y roles |
| Roles | Guardar cambios (→) | Alt + S nuevo rol · Alt + X borrar (→) | Descartar |
| Actividad | — | Alt + W revisar el registro | Filtros |
| Procesos | Nuevo diagrama; editando, Guardar | Alt + S editar · Alt + U bajar · Alt + W versiones · Alt + X borrar (→) | Cambiar nombre; traer de un archivo |
| Claves de servicios | — | — | Todas: son cambios de poder |
| Configuración | — | — | Animaciones, colores |
| Sugerencias | Marcar hecho | Alt + X descartar (→) | Filtros |

Las teclas del dibujo de Procesos (RF-PN-18) aparecen en el panel y no se cambian. La construcción revisa la lista
contra los botones de cada pantalla.

## 5. Orden, tamaño y efecto

**El cursor va primero:** hace alcanzables las piezas que los atajos necesitan (el atajo de lo delicado lleva a un
botón que tiene que verse marcado). Los atajos empiezan con el cursor construido. El módulo `shortcuts` puede hacerse
en paralelo desde que se aprueba el ADR.

| Cursor | Tamaño | Atajos | Tamaño |
|---|---|---|---|
| Diseño del aspecto, con capturas | S | Diseño de la lista y del panel, con capturas | S |
| Módulo `arrow-cursor`, README y pruebas | L | Módulo `shortcuts`, README y pruebas | M |
| Piezas de `ui-kit` alcanzables | M | Guardado: tabla, ruta y auditoría | S |
| Ventanas, listas y avisos | M | Pantalla «Atajos de teclado» y panel | M |
| Inventario, tableros y Procesos | S | Declarar las acciones de las 23 pantallas | L |
| Recorridos con teclado de cada pantalla | M | Recorridos | S |
| Auditoría de seguridad | XS | Auditoría de seguridad | S |
| **Total** (7 tarjetas) | **XL** | **Total** (7 tarjetas) | **L** |

- **Peso:** la primera carga mide **85,1 KB** gzip de 100. Los módulos se cargan después de la primera pantalla y
  suman menos de 1 KB a ella. Los tamaños de RF-TE-35 son estimaciones: se miden al construir. Como referencia, el
  editor de diagramas entero pesa 17,9 KB.
- **Capturas** (549): no deberían cambiar, porque el cursor no se ve hasta tocar una tecla. Se suman las suyas. Si el
  nombre de un botón muestra su tecla al pasar el mouse, cambian las que tengan ese nombre a la vista.
- **Recorridos:** tres usan el teclado (`everyScreen`, `accountOverScreen`, `processesTouchKeys`); los dos primeros
  solo Esc, que no cambia. El tercero entra al dibujo con Tab: se revisa.
- **Reglas aprobadas que cambian:** «Sin atajos de teclado en el MVP» de [lineamientos.md](../ux/lineamientos.md)
  `[SI]` y la excepción a RNF-06 `[SI]`. No se tocan hasta que el responsable las apruebe (Q-130, Q-132). El resto de
  esa regla (Esc cierra, Enter confirma en una caja, sin letras sobre los botones) sigue igual.

## 6. Fuentes

- W3C, ARIA Authoring Practices: [teclado](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/) (un solo
  foco; Tab entre componentes y flechas adentro; choques), [grilla](https://www.w3.org/WAI/ARIA/apg/patterns/grid/)
  (recorrer y editar una celda), [ventana](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) (retener el foco,
  devolverlo, empezar en lo menos destructivo), [opciones](https://www.w3.org/WAI/ARIA/apg/patterns/radio/) (en una
  barra, las flechas no eligen).
- WCAG 2.2: [2.1.1 teclado](https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html),
  [2.1.4 atajos de una letra](https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts.html),
  [2.4.3 orden del foco](https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html).
- Chrome: [atajos en Windows](https://support.google.com/chrome/answer/157179?hl=en&co=GENIE.Platform%3DDesktop);
  [qué teclas no suelta](https://github.com/chromium/chromium/blob/main/chrome/browser/ui/browser_command_controller.cc)
  (`IsReservedCommandOrKey`: ninguna si la aplicación está instalada en su propia ventana);
  [anuncio de `focusgroup`](https://groups.google.com/a/chromium.org/g/blink-dev/c/53PP0LgddCQ).
- [CSS Spatial Navigation](https://www.w3.org/TR/css-nav-1/) (borrador de 2019): cómo se elige lo más cercano; en una
  caja, las flechas son de la rayita.
- [NVDA, guía del usuario](https://download.nvaccess.org/documentation/userGuide.html): modo de lectura y modo de foco.
- AltGr informada como Ctrl + Alt en Windows: [Mozilla 900750](https://bugzilla.mozilla.org/show_bug.cgi?id=900750).
  Alt con el teclado numérico: [Alt code](https://en.wikipedia.org/wiki/Alt_code).
- Lectores que escriben como teclado: [onScan.js](https://github.com/axenox/onscan.js) (30 ms por carácter en
  promedio; Enter como final).
- `aria-keyshortcuts`:
  [MDN](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-keyshortcuts).

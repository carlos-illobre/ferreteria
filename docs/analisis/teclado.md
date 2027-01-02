# Teclado: lo relevado, la base y las teclas

Sostiene los requisitos de [teclado.md](../requerimientos/teclado.md) y [CU-24](../casos-de-uso/CU-24-teclado.md).

## 1. Cómo está hoy

Relevado en la aplicación (datos inventados, 1366 × 768, 23 pantallas) y en el código:

| Qué | Hallazgo |
|---|---|
| Llegar a «Cobrar» con Tab | 80 veces, con cuatro productos en la venta |
| Renglones que se tocan | No se alcanzan con el teclado en Vender, Planillas, Productos, Historial, Ventas y Clientes. En Historial, Ventas y Clientes el renglón no tiene ningún botón: su detalle **solo se abre con el mouse** |
| Ventanas | Tab se escapa a lo de atrás (12 veces desde «Agregar un cliente» llega al menú). Esc cierra la de arriba |
| Listas desplegables | Al abrirlas, las flechas no hacen nada |
| Mantener Enter | Repite: sobre «Más», la cantidad pasa de 1 a 9 |
| Lector de códigos que escribe | Con el cursor en «Cobrar», 13 números rápidos y Enter **cobran la venta** |
| Atajos | No existe ninguno. La letra `key` de cada sección (`app/menu.ts`) no la lee nadie |

Las flechas ya significan algo en las cajas de texto, en el buscador con su lista abierta, en el campo de fecha (↓
abre el calendario), en las paletas de colores y en el dibujo de Procesos. No hay deslizadores ni listas virtuales: lo
largo llega en páginas.

## 2. Qué viene de la base

La base es `packages/keyboard`, de la aplicación anterior del responsable: TypeScript sin librerías ni nada del
negocio (declara Preact, pero ningún archivo lo usa).

**Medido:** 898 líneas de código y 1116 de pruebas; 72 pruebas, que pasan con el 100 % de cobertura; 4,0 KB gzip las
dos partes juntas (2,8 las flechas y 1,6 los atajos). Probada sobre las pantallas de hoy, con los atributos puestos a
mano, la marca recorre los renglones y el menú sin sacar el cursor del buscador, y Enter abre el cliente marcado.

**Lo que se toma igual**

| Qué | Dónde está en la base |
|---|---|
| La marca aparte del cursor | `navigation/marks` |
| Alt + 0 y las letras solas en el menú | `navigation/navigation` |
| La lista con su caja (`aria-controls`) | `navigation/boxes` |
| Escribir una combinación siempre igual, por la tecla física; AltGr llega como Ctrl + Alt y no se confunde | `shortcuts/combo` |
| Las acciones con nombre, declaradas aparte de las teclas; el mapa de cada persona y sus choques | `shortcuts/define`, `shortcuts/keymap` |
| Teclas que no se pueden elegir | `shortcuts/reserved` |
| Letras a la vista solo con Alt apretado; como mucho ocho por pantalla; cambiar de lugar; volver a como viene | Sus reglas |

**Lo que se cambia**

| En la base | Acá | Por qué |
|---|---|---|
| Con un renglón marcado y el cursor en un botón, **un solo Enter hace las dos cosas** (probado en Vender: abre el renglón y cobra) | Tab, un clic o escribir sacan la marca, y Enter es de uno solo | Cobraría sin querer |
| Mantener Enter o un atajo repite (probado: cinco avisos, cinco clics) | Actúa una sola vez | Igual |
| Nada frena el Enter de un lector de códigos sobre un botón | Regla de los 50 ms | Igual |
| ← y → salen de una caja desde las puntas del texto | Con el cursor en una caja son siempre del texto; las flechas marcan la caja y el cursor entra con Enter o Tab | Decisión del responsable |
| Tab sale de una ventana abierta | Da la vuelta adentro, de caja en caja | Se tocaba lo de atrás sin verlo |
| La marca es solo una clase CSS: un lector de pantalla no se entera | `aria-activedescendant` y una región de avisos | RF-TE-15 |
| Enter en la caja principal, sin nada marcado, hace la acción principal | No hace nada | En Vender cobraría desde el buscador vacío |
| Alt + E escanea; Alt + Mayús + O y A | Alt + S escanea; nada con Alt + Mayús | Alt + E abre el menú de Chrome; Alt + Mayús cambia el idioma del teclado en Windows |
| Se elige también con Ctrl, Alt + Mayús, F1 a F12 o una tecla sola | Solo Alt y una letra o un número | Decisión del responsable; una tecla sola se mezcla con escribir (WCAG 2.1.4) |
| «/» lleva al buscador | Alt + B | Ver «Un solo juego de teclas» |
| «Otras cosas» es un botón en cada renglón, ficha y pantalla | Una lista que se arma con los botones que ya están | No cambia el diseño aprobado |
| Las flechas y los atajos comparten dos archivos (`layers`, `combo`) | Ninguno: Alt + 0 y Alt + . son dos atajos de la aplicación, que llaman a `toMenu()` y `openMore()` | Dos módulos que no se importan |
| La marca se esconde al mover el mouse | Al hacer clic | En una notebook, rozar el panel la borraba |
| Las flechas en una ventana van de a uno | En el calendario, ↑ y ↓ cambian de semana; en un tablero, ← y → de columna | Son de dos dimensiones |
| Es un permiso, «Atajos de teclado» | Sin permiso | El responsable no lo pidió |

De la otra aplicación anterior se toma el reparto de letras: a cada opción de «Otras cosas», la primera letra libre de
su nombre.

**Trabajo para traerla:** pasar nombres y comentarios a inglés; unos 25 ajustes que marca ESLint (14 por complejidad,
8 tipos de retorno, y largo y anidamiento); y `happy-dom` (MIT), el navegador simulado de sus pruebas, que es una
librería nueva de desarrollo y va en un PR propio (Constitución 8.6, ADR-0055 §3).

**Lo que le pide a nuestro HTML:**

| Marca | Dónde | Piezas |
|---|---|---|
| `data-mark` | Lo que se recorre | `SideItem`, `TableRow`, `ListItem`, `StepRow`, `BoardCard`, `MenuList`, `CalendarDays` |
| `data-letters`, `data-key` | El menú y sus letras | `Sidebar`, `SideItem` |
| `data-tabs` | Las pestañas, de la sección y de adentro de la pantalla | `FrameTabs`, `Segmented`, `ChipGroup` |
| La ventana de arriba | Se reconoce por `role="dialog"` y `role="menu"`, que ya están | `Drawer`, a revisar |
| `id` y nombre del renglón | Para el lector de pantalla | `TableRow` (hoy el renglón no tiene nombre), `SearchField` |

Son unos diez archivos de `ui-kit`. El cierre con Esc sigue siendo el de `useLayer`: la base no toca una tecla que ya
se usó.

## 3. Lectores de pantalla y accesibilidad

**La marca aparte se le puede contar a un lector de pantalla:** la norma permite que una caja de texto o de búsqueda
señale con `aria-activedescendant` algo de la lista que controla (`aria-controls`), con el foco quieto en la caja. Es
lo que hacen los buscadores con lista o con grilla. Probado en Clientes: Chromium informa el buscador con el foco y el
renglón marcado como su elemento activo; falta ponerle nombre al renglón.

- **Límite:** vale solo desde una caja hacia su lista. Para el menú, las pestañas o sin caja, la norma no lo cubre: lo
  dice una región de avisos.
- En el modo de lectura de NVDA, las flechas son del lector. Esa persona recorre como en cualquier sitio, y alcanza
  las cajas con Tab, y los botones y renglones con las teclas de su lector.
- **No incumple ninguno de los criterios revisados** de WCAG 2.2: todo se hace con el teclado (2.1.1), de una ventana
  se sale con Esc (2.1.2), los atajos llevan Alt (2.1.4), Tab sigue el orden de la pantalla (2.4.3) y el foco y la
  marca se ven (2.4.7).
- No se probó con un lector de pantalla: es parte de la construcción.

## Un solo juego de teclas

**Todo es Alt y una tecla.** F2, F8 y «/» no se ganan su lugar:

| Tecla | Por qué no |
|---|---|
| F2 y F8 | En muchas notebooks piden Fn; no se ven al apretar Alt; repiten a B y S |
| F4 y F9 | Edge las usa (barra de direcciones y lector inmersivo) |
| «/» | En el teclado en español son dos teclas (Mayús + 7), y no sirve dentro de una caja, que es donde suele estar el cursor; se usa en nombres como 1/2" |
| Alt + D, E y F | Barra de direcciones y menú de Chrome |

Quedan 24 letras: A, B, C, G a Z y Ñ. **Falta probarlas en la notebook del local** al final, con el navegador
que se usa: las pruebas automáticas mandan la tecla directo a la página y no ven lo que hace el navegador.

## Teclas de fábrica

**Provisorias** hasta que el responsable las pruebe en la notebook del local, junto con sus demás pruebas al terminar la
construcción. Están todas en un archivo (ADR-0058 §3): lo que diga la prueba cambia solo ese archivo y esta tabla.

**En toda la aplicación** (no cuentan en las ocho):

| Tecla | Qué hace |
|---|---|
| Alt + 0 | Ir al menú |
| Alt + . | «Otras cosas» |
| Alt + 1 a 7 | Las pestañas de la sección, en orden |
| Alt + Z | «Deshacer» del último aviso |
| Alt + I | Ocultar o mostrar los importes |
| Alt + H | Buscar un producto por voz, donde hay un buscador de productos; otra vez, termina (RF-VE-21) |

**En el menú, después de Alt + 0** (letra sola): V Vender · L Listas de precios · M Mercadería · J Ventas del día y
caja · C Clientes · F Costos · H RRHH · R Reportes · P Procesos · S Sugerencias · D Administración · G Configuración. Reemplazan a las de `app/menu.ts`.

**Por pantalla.** B, S, P y X significan siempre lo mismo. **(→)** lleva al botón y Enter lo hace (RF-TE-24). Lo que
es de un renglón vale para el marcado.

| Pantalla | P, lo principal | Otras | Letras |
|---|---|---|---|
| Vender | Cobrar | B buscar · S escanear · N cantidad (sin marca, la de lo último que se sumó) · X sacar el renglón · C cliente · G cómo paga · O precio a mano | 8 |
| Planillas | Elegir archivo | — | 1 |
| Productos | Agregar a la venta | B buscar · S escanear · U sumar al pedido | 4 |
| Historial | — | B buscar | 1 |
| Ficha del producto | Agregar a la venta | U agregar a un pedido · N contar · L ubicación y mínimo · X dar de baja | 5 |
| Inventario | Guardar | B buscar · S escanear · L ubicación y mínimo · X dar de baja | 5 |
| Recepción | Sacar la foto; después, Confirmar y sumar al stock | A subir un archivo | 2 |
| Pedidos | Hacer un pedido | T lista o tablero · X cancelar el pedido marcado | 3 |
| Pedido | Marcar como enviado; después, Recibir | B buscar · S escanear · N cantidad · U sumar todos los sugeridos · X sacar el renglón | 6 |
| Facturas | Fotografiar una factura | G marcar pagada · T lista o tablero | 3 |
| Ventas del día y caja | Abrir o cerrar la caja | V ventas en papel · O ver otro día. En la ventana de una venta: X anular · U devolver | 3 |
| Clientes | Agregar un cliente | B buscar | 2 |
| Cliente | Cobrar | V venderle algo · R editar los datos · X bloquear | 4 |
| Costos fijos | Anotar un costo fijo | T lista o tablero | 2 |
| Recibo de sueldo (emitido) | — | T ver la hoja en pantalla completa | 1 |
| Anomalías | La solución propuesta (pedir el lector, →) | — | 1 |
| Parámetros | Guardar cambios | X descartar (→) | 2 |
| Copias de seguridad | Hacer una copia ahora | A guardar los ajustes · C conectar Google Drive | 3 |
| Roles | Guardar cambios (→) | N nuevo rol · X borrar | 3 |
| Procesos | Editar; editando, Guardar | N nuevo diagrama · X borrar | 3 |
| Sugerencias | Marcar hecho | X descartar | 2 |
| Reportes, Usuarios, Actividad, Claves de servicios, Configuración | — | — | 0 |

La construcción revisa la lista contra los botones de cada pantalla. Las teclas del dibujo de Procesos no se cambian.

**«Otras cosas»:** ninguna pantalla necesita un botón nuevo. La lista sirve donde el renglón tiene varias acciones:
Vender (foto, código de barras, ganancia: abre sus opciones; si nunca se vendió, cada una con su número), Productos (foto, código de barras), Planillas (bajar la planilla), Pedidos
y Facturas (pasar a otra columna), Pedido (descuento) y Usuarios (roles y acceso de cada persona). Sin renglón
marcado, la cabecera la tiene en Inventario, Ventas, Cliente, Costos fijos y Actividad; en Procesos son los botones
del diagrama abierto.

## Acciones sin deshacer ni confirmación

Revisadas una por una en el código. Tienen «Deshacer»: cobrar, cobrar una cuenta, anular, devolver, ventas en papel,
abrir y cerrar la caja, sacar un renglón, precio a mano, conteo, baja, recepción, pedidos (enviar, cancelar, sumar,
sacar), facturas, costos fijos, clientes (agregar, editar, bloquear), anomalías, parámetros, correos y categorías,
borrar un diagrama y Sugerencias.

Estas no tienen ninguna de las dos, así que su atajo **lleva al botón**:

| Acción | Dónde | Tecla de fábrica |
|---|---|---|
| Guardar cambios de un rol (cambia lo que puede hacer cada persona que lo tiene) | Roles | P |
| Descartar los cambios | Roles, Parámetros, Copias de seguridad (sus ajustes) | X en Parámetros |
| Guardar los roles de una persona | Ventana de Usuarios | P |
| Pedir el lector nuevo (abre un pedido público) | Anomalías | P |
| Volver a esta versión | Ventana «Versiones» de Procesos | P |
| Ver cómo quedó (descarta lo propio) | Ventana de Procesos | Sin tecla |
| Salir de la aplicación | Menú de la persona, Configuración | Sin tecla |

También lleva al botón, y no lo aprieta, la P de una ventana que es la única protección: «Borrar el rol»,
«Desconectar» Google Drive, «Borrar» una clave, «Salir sin guardar» y «Confirmar e importar» (IVA de una planilla).
Lo mismo «Cerrar la caja», aunque tiene «Deshacer»: lo decidió el responsable. Abrirla es en el momento.
Así, repetir la tecla no confirma sola.

Guardar un diagrama no está en la lista: cada guardado es una versión y la anterior queda (RF-PN-07).

## 4. Módulos, orden y tamaño

Los módulos, sus contratos y cómo viene el código: [ADR-0058](../adr/0058-teclado.md). Las tarjetas:
[plan de construcción](../plan/construccion.md#ampliación-teclado).

## 5. Fuentes

- La base: `packages/keyboard` y las reglas de sus atajos, y las decisiones sobre el teclado de la otra aplicación
  anterior del responsable, leídas en sus repositorios.
- W3C, ARIA Authoring Practices: [teclado](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/),
  [caja con lista o grilla](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) (el foco queda en la caja),
  [ventana](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) (retener el foco, devolverlo, empezar en lo menos
  destructivo). [WAI-ARIA 1.2](https://www.w3.org/TR/wai-aria-1.2/): `aria-activedescendant`.
- WCAG 2.2: [2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html),
  [2.1.2](https://www.w3.org/WAI/WCAG22/Understanding/no-keyboard-trap.html),
  [2.1.4](https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts.html),
  [2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html).
- Atajos de [Chrome](https://support.google.com/chrome/answer/157179?hl=en&co=GENIE.Platform%3DDesktop) y de
  [Edge](https://support.microsoft.com/en-us/microsoft-edge/keyboard-shortcuts-in-microsoft-edge-50d3edab-30d9-c7e4-21ce-37fe2713cfad)
  en Windows.
- AltGr informada como Ctrl + Alt en Windows: [Mozilla 900750](https://bugzilla.mozilla.org/show_bug.cgi?id=900750).
- [NVDA, guía del usuario](https://download.nvaccess.org/documentation/userGuide.html): modo de lectura y modo de foco.
- Lectores que escriben como teclado: [onScan.js](https://github.com/axenox/onscan.js) (30 ms por carácter en promedio).

# Los tokens: qué variable usar para cada cosa

Están en `assets/kit/tokens.css` (paleta Lavanda, la de arranque, claro). `theme-dark.css` y cada
`palettes/<id>.css` redefinen **solo los colores**, con los mismos nombres. Por eso una pieza
o una pantalla que usa variables anda en los dos modos y en todas las paletas, y una que
escribe un color fijo se rompe en alguno.

**Regla:** en el CSS de una pantalla no hay `#…`, `rgb(…)`, sombras ni letras escritas a mano.
Si falta una variable para algo, se agrega a `tokens.css` **y** a todas las paletas, claro y oscuro.

## Fondo, tarjetas y campos

| Variable | Para qué |
|---|---|
| `--background` | El fondo liso de la página. |
| `--wash` | El degradé suave detrás de la pantalla (es un `linear-gradient`: va en `background`, no en `color`). |
| `--surface` | Tarjetas, listas, diálogos, el menú. |
| `--surface-hover` | Una fila o tarjeta bajo el mouse. |
| `--pressed` | Lo que se está apretando. |
| `--sunken` | Campos y cosas hundidas (buscador, `.thumb`, el interruptor segmentado). |
| `--sunken-2` | Un hundido dentro de otro (la pista de `.meter`). |
| `--border` | El borde de las tarjetas y los botones normales. |
| `--border-strong` | Un borde que tiene que notarse (contorno). |
| `--rule` | Las rayas entre renglones. |

## Textos

| Variable | Para qué | Contraste mínimo sobre `--surface` |
|---|---|---|
| `--ink` | El texto principal y los números. | 7:1 |
| `--text-2` | El secundario: `.quiet`, rótulos, detalles. | 4.5:1 (también sobre `--background` y `--sunken`) |
| `--text-3` | El apagado: `.quieter`, marcadores de posición, íconos de apoyo. | 4.5:1 (también sobre `--background` y `--sunken`) |
| `--disabled-text` | La letra de un botón apagado (`disabled`). | sin mínimo: la única excepción |

Toda letra pasa 4.5:1 contra el fondo, la tarjeta y un campo. `--text-3` queda casi en el tono de
`--text-2`: los separan el tamaño y el peso, no el color.

## Marca y acción: los dos colores de la paleta

| Variable | Para qué |
|---|---|
| `--brand` | Lo secundario de color: enlaces, dónde estoy en el menú, íconos de marca, el foco. Es texto en `.btn` y `.btn-soft`: 4.5:1 sobre `--surface` y `--sunken`. |
| `--brand-2` | La marca apretada o más oscura. |
| `--brand-soft` | El fondo suave de marca (`.btn-soft`, `.tile`, `.avatar`, aviso `info`). |
| `--brand-text` | La marca como texto sobre `--surface` (4.5:1). |
| `--on-brand` | La letra sobre `--brand` lleno. |
| `--action` | **La acción**: `.btn-primary`, `.meter`. El único color fuerte de la pantalla. |
| `--action-strong` | La acción apretada. |
| `--action-soft` | El fondo suave de la acción (`.tile.action`, `.pill.action`). |
| `--action-text` | La acción como texto sobre `--surface`. |
| `--on-action` | La letra sobre la acción. En Lavanda es **oscura**: el turquesa con letra blanca da 2:1. |

## Lo elegido y lo que flota

| Variable | Para qué |
|---|---|
| `--selected`, `--on-selected` | La píldora de las pestañas y el segmento elegido, con su letra. |
| `--float`, `--on-float` | Lo que flota oscuro sobre todo: tostada, globo de una tecla, la letra de Alt. |

## Señales

Cada una tiene tres: el color lleno (punto, borde, ícono), el `-soft` (fondo de pastilla o
aviso) y el `-text` (como texto sobre `--surface` y sobre su `-soft`, 4.5:1).

| Señal | Variables | Uso |
|---|---|---|
| Bien | `--success`, `--success-soft`, `--success-text` | Hecho, listo, cobrado. |
| Atención | `--urgent`, `--urgent-soft`, `--urgent-text` | Falta poco, espera, vence. |
| Mal | `--error`, `--error-soft`, `--error-text` | Error, atrasado, borrar. |
| Texto de un aviso | `--notice-success`, `--notice-urgent`, `--notice-error` | La letra de `.notice.*` sobre su `-soft`. |
| Sobre una señal llena | `--on-signal` | Blanco fijo. |

Una señal nunca va sola: siempre con una palabra o un ícono.

## Colores fijos con significado

`--pay-cash`, `--pay-transfer`, `--pay-card`, `--pay-account` (y cada `-soft`): el ejemplo del
kit son medios de pago. Son los que la persona reconoce por el color (como el verde del
efectivo): **el mismo tono en todas las pantallas y en todas las paletas**; solo cambia, poco,
en el oscuro para que se lea. Si el rubro tiene otros (estados de un turno, categorías),
seguí el mismo esquema: `--<cosa>-<valor>` y `--<cosa>-<valor>-soft`, en `tokens.css` y en
todas las paletas con el mismo tono.

`--chart-prev`: la serie «anterior» de un gráfico, neutra.

## Capas, vidrio y escenario

| Variable | Para qué |
|---|---|
| `--backdrop` | El velo detrás de un diálogo u hoja. |
| `--on-soft` | Un fondo blanco translúcido dentro de algo de color (el «?» dentro de un aviso). |
| `--glass-bg`, `--glass-surface` | Las barras fijas con vidrio (cabecera compacta, barra de acción del celular). |
| `--stage` | Lo de afuera del teléfono en las maquetas de celular. |
| `--knob` | El redondel del interruptor: blanco fijo. |

## Sombras y foco

| Variable | Para qué |
|---|---|
| `--shadow-1` | Tarjetas y botones normales: apenas. |
| `--shadow-2` | Lo que se levanta (un menú, una tarjeta al pasar). |
| `--shadow-3` | Diálogos y hojas. |
| `--shadow-up` | Barras de abajo (sombra hacia arriba). |
| `--shadow-action` | El relieve de abajo de los botones (`inset 0 -2px 0`). |
| `--shadow-press` | El relieve más chico, al apretar o en piezas chicas. |
| `--shadow-field` | La sombra hacia adentro de un campo (en oscuro, `none`). |
| `--ring`, `--ring-error` | El anillo del foco y el de un campo con error. |

En las paletas solo cambia el color de la sombra; la forma es la misma.

## Lo que no cambia con la paleta

| Variable | Valor |
|---|---|
| `--font-display` | Kanit: títulos, números, botones, pestañas, menú. |
| `--font` | Manrope: el texto. |
| `--s1` … `--s12` | Espacios, múltiplos de 4 (4, 8, 12, 16, 20, 24, 32, 40, 48). |
| `--radius-sm`, `--radius`, `--radius-card`, `--radius-sheet`, `--radius-round` | 12, 16, 24, 32 y 999 px. |
| `--ease`, `--ease-out`, `--spring` | Curvas. |
| `--time-micro`, `--time`, `--time-nav` | 120, 200 y 320 ms. |
| `--sidebar`, `--sidebar-collapsed` | 232 y 72 px. |
| `--nav-h`, `--home-bar`, `--pad` | El menú de abajo del celular, la raya de inicio y el margen lateral (16 px). |

## Las letras

Están en `assets/kit/fonts/` (woff2, licencia OFL en `OFL.txt`) y las carga `tokens.css` con
`@font-face`: la maqueta se ve igual sin internet. No uses Google Fonts ni otra letra de afuera.

# Las piezas del kit y el marco

Todo está en `assets/kit/kit.css` y se ve funcionando en `assets/kit/showcase.html`. Cada pieza
toma sus colores de las variables (`tokens.md`), así que anda en claro, en oscuro y en
cualquier paleta sin tocar nada. Si una pantalla necesita algo que no está acá, se arma con
estas mismas variables en el `<style>` de la pantalla.

## Índice

1. Letra y texto
2. Disposición
3. Íconos
4. Botones
5. Pastillas, contadores y señales
6. Pestañas, segmentos y chips
7. Campos
8. Tarjetas y datos
9. Tabla y lista
10. Avisos, vacío y cargando
11. La ayuda «?» y el desplegable
12. La muestra de colores
13. El marco: `<body>`, cabecera, «…», teclado
14. La API `window.Mock`
15. Solo en el celular

## 1. Letra y texto

| Clase | Qué es | Letra |
|---|---|---|
| `.t-total` | El número de la tarea (un total, un saldo) | Kanit 40+ |
| `.t-title` | El título de la pantalla (lo pone el marco con `data-title`) | Kanit 28 |
| `.t-section` | El título de una tarjeta o grupo | Kanit 18 |
| `.t-number` | Un número destacado | Kanit |
| `.t-row` | La línea principal de un renglón | Manrope 15 negrita |
| `.t-body` | Texto corrido | Manrope 15 |
| `.t-label`, `.t-detail` | Rótulo y detalle, en el secundario | Manrope 13 |
| `.quiet` | Un dato al lado de la tarea (secundario) | Manrope 13 |
| `.quieter` | El dato de un dato (apagado) | Manrope 12 |
| `.group-head` | Encabezado de un grupo, en versalitas | Kanit 12 |
| `.num` | Cifras tabulares y sin cortar: todo importe o cantidad | — |
| `.peso` | El signo `$` chico y subido: `<span class="peso">$</span>31.400` | — |
| `.strike` | Tachado y apagado (un precio anterior) | — |
| `.link` | Un enlace en la marca | — |

En JS: `Mock.money(31400)` da `$ 31.400`; `Mock.moneyHtml(31400)` lo da con `.peso`;
`Mock.thousands(1284)` da `1.284`.

## 2. Disposición

- `.stack`: columna con separación de 12 px. `.row`: fila centrada. `.wrap`: fila que se parte.
- `.g2`, `.g3`, `.g4`: grillas de 2, 3 o 4 columnas iguales; en el celular pasan a una
  (`.g2.keep` conserva dos).
- `.grow`: ocupa lo que sobra en una fila. `.divider`: una raya fina.

## 3. Íconos

Lucide (licencia ISC), dibujados por `icons.js`:

```html
<i class="icon" data-icon="search"></i>      <!-- 20 px; .icon-s 16, .icon-l 24, .icon-xl 40 -->
```

En JS: `Mock.icon("search", "icon-s")` devuelve el SVG. Si el nombre no está, la consola avisa
«Falta el ícono» (y `screenshots.py` falla). Para ver los que hay, la sección «Íconos» de la
muestra o `Object.keys(ICONS)` en `icons.js`. Elegí íconos del rubro de la maqueta.

## 4. Botones

```html
<button class="btn btn-primary">Cobrar</button>        <!-- la acción: UNA por pantalla -->
<button class="btn">Normal</button>
<button class="btn btn-soft"><i class="icon-s" data-icon="scan-line"></i>Suave</button>
<button class="btn btn-outline">Contorno</button>
<button class="btn btn-plain">Liso</button>
<button class="btn btn-danger">Borrar</button>          <!-- .strong: lleno, para lo irreversible -->
<button class="btn btn-icon" aria-label="Más"><i class="icon" data-icon="ellipsis"></i></button>
<button class="btn btn-primary lg"><span>Cobrar</span><span class="hint">Enter</span></button>
```

Tamaños `.sm` y `.lg`; `.block` ocupa todo el ancho. Todos llevan la sombra de relieve abajo y
bajan 1 px al apretarse. `disabled` los apaga. `Mock.busy(btn, ms, fn)` muestra la ruedita si
tarda más de 300 ms. `data-key="C"` muestra la letra con Alt (computadora).

## 5. Pastillas, contadores y señales

```html
<span class="pill">Normal</span>  <span class="pill brand">Marca</span>  <span class="pill action">Acción</span>
<span class="pill success"><i class="icon-s" data-icon="circle-check"></i>Bien</span>
<span class="pill urgent">Atención</span>  <span class="pill error">Error</span>  <span class="pill outline">Contorno</span>
<span class="count">3</span>  <span class="count strong">7</span>  <span class="soon">Pronto</span>
<span class="dot success"></span>   <!-- .urgent .error .off: siempre con una palabra al lado -->
<span class="pay cash">Efectivo</span>  <span class="pay transfer">…</span>  <span class="pay card">…</span>  <span class="pay account">…</span>
```

`.pills` agrupa varias. Los filtros con número son `.stat-pills`:

```html
<div class="stat-pills">
  <button class="stat-pill urgent" aria-pressed="true"><i class="icon-s" data-icon="clock"></i>Esperan <b class="n">5</b></button>
  <button class="stat-pill success">Listos <b class="n">3</b></button>
</div>
```

Un filtro en cero no se muestra (salvo el elegido).

## 6. Pestañas, segmentos y chips

Las **pestañas de la pantalla** las arma el marco desde `MOCK_APP.menu[].tabs`: no se escriben.
Son un interruptor segmentado con una píldora (`.tab-ink`) que se desliza a la elegida. Para
cambiar el número de una: `Mock.setCount("<id de la pestaña>", n)` (lo oculta en 0 y vuelve a
medir la píldora).

Dentro de la pantalla:

```html
<div class="segmented"><button class="is-selected">Hoy</button><button>Semana</button><button>Mes</button></div>
<div class="chips"><button class="chip is-selected">Todos <span class="n">24</span></button><button class="chip">Activos</button></div>
```

`.segmented.block` ocupa el ancho con partes iguales. El marco cambia `is-selected` al tocar un
segmento; escuchá el `click` para lo demás.

## 7. Campos

Hundidos, sin relieve, con el anillo de marca al foco.

```html
<label class="search lg"><i class="icon" data-icon="search"></i><input placeholder="Buscá un producto"></label>
<div class="search-top"><label class="search lg">…</label><button class="btn btn-soft">Escanear</button></div>
<div class="field"><label>Nombre</label><input class="input" value="…"></div>
<div class="field"><label>Rubro</label><select class="select"><option>…</option></select></div>
<div class="field"><label>Precio</label><div class="input-group"><span class="affix">$</span><input class="input num"></div></div>
<div class="field"><label>Correo</label><input class="input is-invalid"><span class="error-text"><i class="icon-s" data-icon="circle-alert"></i>Falta la @</span></div>
<textarea class="textarea"></textarea>
<span class="qty"><button aria-label="Uno menos"><i class="icon-s" data-icon="minus"></i></button><input value="2"><span class="unit">un.</span><button aria-label="Uno más"><i class="icon-s" data-icon="plus"></i></button></span>
<label class="check"><input type="checkbox" checked> Avisar por correo</label>
<button class="switch is-on" role="switch" aria-checked="true" aria-label="…"></button>
```

El error se dice en palabras debajo del campo, no solo con el borde rojo.

## 8. Tarjetas y datos

```html
<div class="card">
  <div class="card-head"><h2 class="t-section">Título</h2><button class="btn btn-plain btn-icon sm" aria-label="Más">…</button></div>
  <div class="card-body stack">
    <div class="hero">                                     <!-- el número de la tarea -->
      <span class="hero-label">Se debe <button class="help-q" data-help="…" aria-label="Ayuda">?</button></span>
      <span class="hero-n num"><span class="peso">$</span>1.234.000</span>
      <span class="quiet">De 12 clientes</span>
    </div>
    <dl class="facts"><dt>Último pago</dt><dd>Ayer, 18:20</dd></dl>
  </div>
  <div class="card-foot"><button class="btn btn-soft sm">Ver</button><span class="grow"></span><button class="btn btn-primary sm">Cobrar</button></div>
</div>
```

Otras:

- `.stats` > `.stat` (con `.ico`, `.label`, `.value`): números de resumen.
- `.go-row`: un renglón grande que lleva a otra pantalla (ícono, texto con `<small>`, chevron).
- `.setting` (con `.s-name`, `.s-range`, `.s-ctl`): un ajuste con su rango y su control.
- `.thumb` (44 px, `.sm`, `.lg`): la imagen o el ícono de un producto.
- `.tile` (`.lg`, `.muted`, `.action`, `.danger`): un ícono en un cuadrado suave.
- `.avatar` (`.lg`): las iniciales de alguien.
- `.meter > b` con `style="width:60%"`: una barra de avance.

## 9. Tabla y lista

```html
<div class="table-wrap"><table class="table">
  <thead><tr><th>Producto</th><th class="r">Precio</th></tr></thead>
  <tbody><tr><td><span class="t-row">Café en grano 1 kg</span><br><span class="quiet">Tostado medio</span></td><td class="r t-row num">$ 18.900</td></tr></tbody>
</table></div>

<div class="list">
  <button class="item">
    <span class="thumb"><i class="icon" data-icon="coffee"></i></span>
    <span class="main"><span class="t-row">Mesa 4</span><span class="quiet">2 cafés · 1 docena de medialunas</span></span>
    <span class="end"><span class="t-row num">$ 14.000</span><span class="quieter">hace 6 min</span></span>
  </button>
</div>
```

`.r` alinea a la derecha. `tr.is-open` marca la fila abierta. En la computadora, las listas
largas son tablas; en el celular, `.list`. Una fila nueva puede entrar con `.enter-row`.

## 10. Avisos, vacío y cargando

```html
<div class="notice info"><i class="icon" data-icon="info"></i><span class="grow">Hay una versión nueva</span></div>
<!-- .success .urgent .error; .inline para uno corto dentro de una tarjeta -->
<div class="empty"><div class="badge"><i class="icon-l" data-icon="inbox"></i></div><div class="t-section">Todavía no hay pedidos</div><button class="btn btn-soft sm">Tomar uno</button></div>
<div class="skeleton" style="height:14px;width:70%"></div>
```

El vacío dice qué falta y ofrece la acción para salir de ahí, en una línea.

## 11. La ayuda «?» y el desplegable

```html
<button class="help-q" data-help="Lo vendido a cuenta que todavía no se cobró." data-help-title="Se debe" aria-label="Ayuda">?</button>
<button class="help-q" data-help="#help-long" data-help-title="Cómo se calcula" aria-label="Ayuda">?</button>
<template id="help-long"><p>Con <b>negritas</b>, párrafos y listas.</p></template>

<details class="disclosure in-card">
  <summary>Datos<span class="sum-val">CUIT · condición · dirección</span></summary>
  <div class="disclosure-body">…</div>
</details>
```

La ayuda abre un globo en la computadora y una hoja en el celular. `data-help-width` cambia el
ancho del globo. El desplegable muestra en `.sum-val` qué hay adentro, para que no haga falta abrirlo.

## 12. La muestra de colores

Las tarjetitas para elegir paleta: una por paleta, que se entiende sin leer (el fondo, una
tarjeta con el texto y el secundario, lo elegido y la acción, y el nombre abajo). Cada una
muestra **su** paleta en el modo puesto; la elegida lleva el anillo y el tilde en la marca.
Al tocar otra, la aplicación entera cambia en el acto con el fundido del modo, y queda
recordada (`localStorage` «pm-palette»). Las flechas pasan de una a otra.

```html
<div class="card"><div class="card-body stack">
  <div class="row"><h2 class="t-section">Colores</h2><button class="help-q" data-help="Vale para este dispositivo. Lo impreso no cambia." aria-label="Ayuda">?</button></div>
  <div id="palette-pick" aria-label="Colores"></div>
</div></div>
<script>Mock.ready(function () { MockPalette.mount(Mock.$("#palette-pick")); });</script>
```

`MockPalette.mount(el)` (de `theme.js`) arma adentro un `.palette-pick[role=radiogroup]` con un
`button.pal-sw[role=radio][data-v="<id>"]` por cada paleta de `MockPalette.list`, y lo mantiene
al día con el evento `palettechange`. `MockPalette.name(id)` da el nombre («Lavanda») para el
resumen del renglón.

- **Va en la pantalla de configuración de la aplicación**, si la tiene, como un renglón propio
  («Colores»), **separado del modo**: el modo sigue en el sol y la luna del marco.
- Sus colores están escritos en `kit.css` (`.pal-sw[data-v]`, `--s-*`), claro y oscuro: es la
  única pieza con colores fijos, porque enseña paletas que no son la puesta. Una paleta propia
  suma sus dos líneas (`palettes.md`, paso 10).
- En el celular, las mismas cuatro en una fila, con 44 px de toque.

## 13. El marco

`frame.js` (computadora) y `phone-frame.js` (celular) arman todo alrededor de `<main id="screen">`.

### `<body>`

| Atributo | Qué hace |
|---|---|
| `data-screen="<id>"` | La pantalla; marca su parte del menú y su pestaña. |
| `data-title="…"` | El título grande. Si falta, sale del menú. |
| `data-section="<id>"` | La parte del menú, si `data-screen` no está en él. |
| `data-tab="<id>"` | La pestaña elegida, si no es `data-screen`. |
| `data-crumb="Clientes\|customers"` | Computadora: una miga arriba del título que vuelve. |
| `data-back="Pedidos\|orders"` | Celular: el «‹ Pedidos» de la cabecera. |
| `data-perm="Tomar pedidos"` | El panel «Estados» ofrece verla sin ese permiso: el marco muestra el aviso y **no** copia los botones de cabecera ni las pestañas. |
| `data-frame="none"` | Sin menú ni cabecera (la muestra); quedan las capas, el teclado y «Estados». |
| `class="phone"` | Lo agrega `phone-frame.js`; todo `body.phone …` del CSS es del celular. |

### Plantillas que lee el marco

- `<template id="header-actions">`: los botones de la cabecera. Un botón con `hidden
  data-dots-item data-icon="printer"` no se ve: va al menú «…» (con `data-label` si su texto es otro).
  En el celular conviene que la cabecera tenga solo el «…».
- `<template id="action-bar">` (celular): la acción principal abajo, sobre el menú, con
  `<div class="bar-row">`.

### Navegación

`data-go="<id>"` en cualquier elemento lleva a `../<id>/index.html` (o a `MOCK_APP.href(id)`).
Si `<id>` no está en `MOCK_APP.ready`, avisa «… todavía no está en la maqueta». En el celular,
`data-how="push"` entra deslizando (por defecto, fundido).

### Teclado (computadora)

Alt muestra las letras (`data-key` y `key` del menú); Alt + letra aprieta. Alt O cambia el modo.
Esc cierra la capa de arriba. El botón de colapsar el menú lateral está junto al sol y la luna.

## 14. La API `window.Mock`

Disponible cuando corre `Mock.ready(fn)` (o el evento `mock:ready`).

| Llamada | Qué hace |
|---|---|
| `Mock.$(sel, root)`, `Mock.$$(sel, root)` | `querySelector` y `querySelectorAll` (este, como arreglo). |
| `Mock.h(html)` | Un elemento desde HTML. |
| `Mock.esc(s)` | Escapa texto para meterlo en HTML. |
| `Mock.icon(name, cls)` | El SVG de un ícono. |
| `Mock.money(n)`, `Mock.moneyHtml(n)`, `Mock.thousands(n)` | Importes con punto de miles. |
| `Mock.param(name, def)` | Un parámetro de la dirección (los casos del panel). |
| `Mock.go(id)`, `Mock.titleOf(id)` | Ir a una pantalla; su nombre en el menú. |
| `Mock.dialog({title, subtitle, icon, tone, body, foot, size, dismissable, onClose})` | Diálogo centrado. Devuelve `{el, close(why)}`. `[data-close]` adentro lo cierra. |
| `Mock.drawer({title, subtitle, body, foot, onClose})` | Hoja lateral (computadora); página en el celular. |
| `Mock.popover(anchor, content, {width, side, alignRight, onClose})` | Globo junto a un elemento; hoja en el celular. |
| `Mock.menu(anchor, [{label, sub, icon, danger, disabled, onClick}, "sep", …])` | Menú «…». |
| `Mock.toast(text, {ok, icon, undo: fn, action: {label, fn}, ms})` | Tostada. Con `undo`, ofrece «Deshacer» 5 s: preferila a un «¿Seguro?». |
| `Mock.busy(btn, ms, done)` | La ruedita en un botón mientras «carga». |
| `Mock.help(anchor, {title, body, width})` | Abre la ayuda a mano. |
| `Mock.addState({id, label, options: [[valor, texto], …], value, onChange})` | Un caso en el panel «Estados». Sin `onChange`, recarga con `?id=valor`. |
| `Mock.setCount(tabId, n)` | El número de una pestaña. |
| `Mock.placeInk(true)` | Vuelve a medir la píldora de las pestañas. |
| `Mock.denied` | `true` si la pantalla se ve «sin permiso»; entonces `Mock.ready` no corre la pantalla. |
| `Mock.phone` | `true` en el celular, para la poca lógica que difiera. |

El modo y la paleta (de `theme.js`, disponibles desde el `<head>`): `MockTheme.get()`,
`MockTheme.toggle()`, `MockTheme.set("dark" | "light" | "device")` y el evento `themechange`;
`MockPalette.list`, `MockPalette.get()`, `MockPalette.name(id)`, `MockPalette.set(id)`,
`MockPalette.mount(el)` y el evento `palettechange`. Los dos cambios son un fundido y van en fila:
si se piden juntos, el segundo espera al primero. No llames a `document.startViewTransition` por
tu cuenta: cortaría el fundido en curso.

Celular, además: `Mock.sheet({title, subtitle, icon, tone, body, foot, dismissable, onClose})`
(la hoja que sube; se cierra tocando afuera, con la cruz o arrastrando la manija),
`Mock.page({title, back, right, body, foot, onClose})` (una ficha que entra de costado, con
«‹ back») y `Mock.vibrate(ms)`.

## 15. Solo en el celular

- El marco arma el teléfono (390 × 844) centrado sobre `--stage`, con la cabecera grande que se
  achica al bajar (`.ph-compact`), las pestañas (`.ph-tabs`), la barra de acción
  (`.ph-actionbar`) y el menú de abajo (`.ph-nav`) con hasta cinco partes.
- Todo lo que se toca mide al menos 44 px (lo pone `body.phone`).
- Un diálogo es una hoja que sube; un detalle es una página (`Mock.page`); la ayuda es una hoja.
- Las tablas de la computadora son listas (`.list`) en el celular.

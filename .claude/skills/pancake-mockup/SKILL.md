---
name: "pancake-mockup"
description: Arma maquetas HTML de pantallas de cualquier aplicación (cualquier rubro) en estilo PancakeSwap, minimalista, redondeado y amable, para computadora (1366 × 768) y celular (390 × 844), con modo claro y oscuro, cuatro paletas (Lavanda, Arcilla, Acero, Bosque) con la muestra de colores para elegirlas y un panel «Estados» para ver cada caso. Trae un kit listo (letra local Kanit y Manrope, tokens, piezas, marco con menú lateral y barra de abajo, íconos) y un script que saca una captura clara y una oscura de cada pantalla. Usala siempre que alguien pida una maqueta, un mockup, un prototipo, un wireframe con estilo, cómo quedarían unas pantallas, el diseño de una pantalla o de una app (también la pantalla de entrada o de inicio de sesión), el «estilo pancake» o algo minimalista y redondeado, con modo oscuro o con paletas; también cuando pida probar colores o una paleta nueva para una interfaz, aunque no nombre esta skill.
---

# pancake-mockup

Maquetas HTML que se abren solas (sin servidor ni internet) en el estilo de PancakeSwap:
fondo suave, tarjetas blancas muy redondeadas, una sola acción fuerte en turquesa, Kanit en
títulos y números, Manrope en el texto. Sirven para que alguien **elija** cómo se va a ver
una pantalla antes de programarla: son baratas, verosímiles y no tienen lógica de verdad.

El kit está en `assets/kit/`. Antes de armar nada, abrí `assets/kit/showcase.html` mentalmente
(o leelo): muestra cada pieza con su HTML. Las referencias se leen cuando hacen falta:

| Archivo | Cuándo leerlo |
|---|---|
| `references/components.md` | Siempre que armes una pantalla: cada pieza con su HTML y la API del marco (`window.Mock`). |
| `references/tokens.md` | Si necesitás un estilo propio de la pantalla: qué variable usar para cada cosa. |
| `references/palettes.md` | Si piden otra paleta, otros colores o una paleta de la marca. |
| `references/lessons.md` | Antes de entregar: los errores que ya se cometieron y por qué. |

## El flujo

### 1. La tarea de cada pantalla, en una línea

Antes de dibujar, escribí para cada pantalla **qué viene a hacer la persona**, en una línea
(«armar el pedido del cliente y cobrarlo», «ver qué pedidos hay que preparar y abrir uno»).
Esa línea decide todo (salvo en la pantalla de entrada, que se arma distinto: ver abajo):

- Lo que hace la tarea va **grande y arriba**, y su botón es el **único** `.btn-primary`
  (el único color fuerte de la pantalla).
- Lo complementario va más chico (`.quiet`, `.quieter`), en el color secundario, detrás de una
  ayuda «?» (`data-help`) o de un desplegable (`details.disclosure`).
- Lo que se usa poco va al «…» de la cabecera (`data-dots-item`).
- Lo que una regla obliga a mostrar se muestra, pero corto.

Escribí la línea como comentario en el `<head>` de la pantalla. Si no sabés cuál es la tarea,
preguntá: no la inventes.

**La pantalla de entrada es la excepción al minimalismo.** Es la puerta de la aplicación: la
primera que ve alguien que todavía no la usa, y funciona como una mini landing que vende, como la
portada de PancakeSwap. Lleva, en este orden de peso:

- **un título grande con la promesa** (qué gana la persona, no el nombre del sistema);
- **la entrada a mano en el primer vistazo** (el botón o el formulario para entrar, sin bajar);
- **tres características técnicas** (anda sin conexión, en el celular y la computadora, es segura…)
  y **tres funcionalidades con impacto visual** (una cifra grande, una ilustración o una mini
  captura de cada una), en tarjetas;
- **«Conocer más»** (por ejemplo, el manual), como enlace o botón suave;
- **una muestra viva de la aplicación**: una pantalla real de la maqueta, chica y en movimiento
  (un número que cambia, un renglón que entra), no una imagen quieta.

Sigue siendo del kit (paleta, letra, tarjetas, una sola acción fuerte: «Entrar»); lo que cambia es
que acá sí hay más texto y más color. En el celular, lo mismo en una columna, con la entrada arriba.

Lo que más la hace destacar es el **contraste**: una escena oscura con la foto de un local real y la
tarjeta de entrar clara al lado, mejor que una portada toda clara. Si el proyecto ya tiene una
entrada que gusta, partí de ella y vestila con el kit (`references/lessons.md`, «Lo que más destaca
en la entrada»).

### 2. La paleta

Por defecto, Lavanda (`lavender`; `?palette=pancake` y `current`, sus nombres viejos, siguen
valiendo). Si la persona tiene una marca o un rubro con colores propios, ofrecé las cuatro
(Lavanda, Arcilla, Acero, Bosque) o armá una quinta con `references/palettes.md`. Todas se pueden
cambiar en vivo desde el panel «Estados», así que no hace falta decidir antes.

**Si la aplicación tiene una pantalla de configuración, la elección de paleta va ahí**, con la
muestra de colores (`MockPalette.mount(el)`, `references/components.md`): un renglón «Colores»
propio, separado del modo. El modo (claro u oscuro) sigue en el sol y la luna del marco y no se
repite en la configuración; la paleta y el modo son dos elecciones distintas y se combinan.

### 3. Copiar el kit

En el proyecto, una carpeta `maqueta/` (o la que pidan) con esta forma:

```
maqueta/
  kit/                      ← copia de assets/kit/ sin showcase.html ni templates/ (opcional dejarlos)
  app.js                    ← window.MOCK_APP: nombre, menú y pantallas hechas (uno solo, para los dos)
  desktop/<id>/index.html   ← una pantalla de computadora
  phone/<id>/index.html     ← la misma pantalla en el celular
```

```bash
mkdir -p maqueta && cp -r <skill>/assets/kit maqueta/kit
```

`<id>` es el id de la pantalla en `MOCK_APP.menu` (en inglés, kebab-case). El marco navega
entre pantallas con `../<id>/index.html`, así que respetá esa forma o definí `MOCK_APP.href`.

### 4. `app.js`, compartido

```js
window.MOCK_APP = {
  name: "Nombre corto", mark: "N",                     // la marca: entra en ~10 letras
  user: { name: "Usuario de prueba", role: "Encargado", initials: "UP" },
  menu: [
    { id: "orders", name: "Pedidos", icon: "receipt", key: "P", tabs: [
      { id: "new-order", name: "Nuevo pedido" }, { id: "today", name: "Del día", count: 4 }] },
    { id: "settings", name: "Ajustes", icon: "settings", key: "A" }
  ],
  ready: ["new-order"]                                  // las demás avisan «todavía no está en la maqueta»
};
```

En el celular el menú de abajo muestra hasta cinco partes; con más, la quinta es «Más».
Los íconos son de Lucide (lista en `icons.js`; si falta uno, la consola avisa «Falta el ícono»).

### 5. Cada pantalla, desde su plantilla

Partí de `kit/templates/desktop.html` y `kit/templates/phone.html`: tienen la estructura, el
orden de los scripts, un caso con datos y el panel «Estados» funcionando.

1. Copiala a `desktop/<id>/index.html` (o `phone/<id>/index.html`).
2. Cambiá las rutas `../` por `../../kit/`, y reemplazá el `<script>` de `MOCK_APP` por
   `<script src="../../app.js"></script>`.
3. En `<body>`: `data-screen="<id>"`, `data-title`, y si hace falta `data-perm`,
   `data-crumb="Volver a|<id>"` (computadora) o `data-back="Pedidos|<id>"` (celular).
4. Reemplazá `<main id="screen">`, `#header-actions` y, en el celular, `#action-bar`.
5. El JS de la pantalla arranca con `Mock.ready(function () { … })`.

El orden de carga no se cambia: `theme.js` y `kit.css` en el `<head>`; al final del `<body>`,
`app.js`, `icons.js`, `frame.js` (o `phone-frame.js`) y recién después el JS de la pantalla.

El CSS propio de la pantalla va en un `<style>` y **solo usa variables** (`var(--surface)`,
`var(--s4)`, `var(--radius)`): ningún color, sombra ni letra fijos.

### 6. Los casos, en el panel «Estados»

El panel (pestaña «Estados» en el borde derecho) ya trae Modo, Paleta y, si la pantalla tiene
`data-perm`, Permiso. Cada caso de la pantalla se agrega así:

```js
Mock.addState({ id: "case", label: "Caso", options: [["normal", "Con cinco productos"], ["empty", "Vacío"]] });
var CASE = Mock.param("case", "normal");   // la pantalla se vuelve a abrir con ?case=empty
```

Pensá los casos que alguien tiene que ver para aprobar: lleno, vacío, con error, con mucho
texto, sin permiso, con un aviso. Uno por opción, no una pantalla por caso.

### 7. Capturas y consola

```bash
python <skill>/scripts/screenshots.py maqueta/desktop maqueta/phone --out maqueta/capturas
```

Saca una captura clara y una oscura de cada `index.html` (computadora 1366 × 768, celular
390 × 844 según la carpeta), cada una de menos de 150 KB, y **falla si la consola tuvo errores
o avisos** (también los íconos que faltan y los archivos que no cargan). Opciones útiles:
`--palette clay`, `--query "case=empty"`, `--device phone`, `--executable-path` (o la variable
`PLAYWRIGHT_CHROMIUM`; en la nube suele estar en `/opt/pw-browsers/chromium`).

**Mirá las capturas** antes de entregar (con la herramienta de leer imágenes): que nada se
corte, que la tarea se vea primero y que el modo oscuro no tenga un color perdido. Las maquetas
no llevan pruebas: se abren y se mira la consola.

**Las capturas no tocan nada.** Después de cambiar algo compartido, abrí con un clic (con un
script corto de Playwright) cada ventana, hoja y desplegable que lo usa, y mirá la consola. Probá
la computadora en varios anchos (1280, 1366, 1500 y 1920), no solo en 1366. Las capturas de
prueba van a una carpeta temporal, nunca dentro de la maqueta.

### 8. Entregar

Decí qué pantallas hay, cómo abrirlas (doble clic en el `index.html`), qué casos tiene el panel
«Estados» y dónde están las capturas. Si hubo algo que decidir (qué va arriba, qué al «…»),
nombralo en una línea para que la persona elija.

## Las pautas del estilo

- **Pestañas con sustantivos, botones con verbos.** Una pestaña es un contexto («Reservas»,
  «Historial»); el verbo en infinitivo es de los botones. Si no, la pestaña parece una acción.
- **Cerca de lo que se usa.** Un panel se ordena por dependencia: el desglose pegado al total, el
  medio de pago pegado al botón que cobra. Lo que se decide junto va junto.
- **Lo que se toca se ve tocable, y lo que no, no.** Un dato (un código, un número de pedido) va
  como texto plano, sin fondo ni borde de botón. El rótulo de un control va dentro del control, no suelto al
  lado de los datos.
- **Listas que crecen, con la cantidad real.** Si algo puede llegar a 20 (sucursales, vendedores,
  categorías), se elige con un solo botón que abre una lista con buscador y alto fijo; nunca una
  fila de chips por elemento.
- **En el celular, nada de scroll horizontal**, tampoco en las pestañas: si no entran, se apila.
- **Una tarea por pantalla, una acción fuerte.** `.btn-primary` una sola vez; lo demás,
  `.btn`, `.btn-soft`, `.btn-plain`. Si hay dos acciones importantes, la segunda es `.btn-soft`.
- **Poco texto, en los dos dispositivos.** Títulos de una o dos palabras, botones con verbo
  («Cobrar», «Marcar listo»), sin frases de relleno. La computadora puede explicar un poco más
  en la ayuda «?»; el celular, menos.
- **Estructura:** menú lateral en la computadora, barra de abajo en el celular; grillas
  (`.g2`, `.g3`, `.stack`, `.row`); pestañas como interruptor segmentado (la «píldora» que se
  desliza); tarjetas (`.card`) y botones redondeados con la sombra de relieve abajo.
- **Letra:** Kanit para títulos, números, botones, pestañas y menú; Manrope para el texto.
  Los importes y cantidades llevan `.num` (cifras tabulares).
- **Modo claro y oscuro:** el botón del sol y la luna está siempre visible (menú lateral en la
  computadora, cabecera en el celular). Arranca como el dispositivo, recuerda lo elegido,
  Alt O lo cambia en la computadora, y el cambio es un fundido suave. Ya lo hace el marco.
- **La paleta, aparte del modo:** se elige con la muestra de colores, en la configuración de la
  aplicación si la tiene; cambia en el acto con el mismo fundido y se recuerda. Si el modo y la
  paleta cambian a la vez, `theme.js` encadena los fundidos: ninguno se corta.
- **Contraste:** toda letra pasa 4,5:1 (la principal, 7:1) contra el fondo, la tarjeta y un campo,
  en las cuatro paletas y en los dos modos, también el texto apagado; la única excepción es la de
  un botón apagado. En el CSS de una pantalla no se inventan grises: se usan `--text-2` y `--text-3`.
- **Señales con palabra o ícono, nunca solo color:** `.pill.success` con «Bien», no un punto
  verde solo.
- **Colores fijos con significado** (ejemplo: medios de pago, `.pay.cash`): el mismo color en
  todas partes y en todas las paletas. Son la única excepción a «todo sale de la paleta».
- **Datos verosímiles e inventados:** nombres de productos, montos y horarios creíbles del
  rubro; nada de datos personales reales (ni nombres, correos, teléfonos o documentos de
  personas reales). El usuario del marco es «Usuario de prueba».
- **Sin permiso:** con `data-perm`, el panel «Estados» deja ver la pantalla sin el permiso; el
  marco muestra el aviso y **no** copia los botones de la cabecera ni las pestañas.
- **Teclado en la computadora:** Alt muestra las letras (`data-key="C"` en un botón; `key` en
  cada parte del menú); Esc cierra la capa de arriba; Enter confirma donde tenga sentido.
- **Movimiento:** solo `transform` y `opacity`, entre 120 y 320 ms; con
  `prefers-reduced-motion` se apaga. No agregues animaciones propias salvo que la tarea lo pida.

## Una pantalla, de un vistazo

```html
<body data-screen="new-order" data-title="Nuevo pedido" data-perm="Tomar pedidos">
<template id="header-actions">
  <button class="btn btn-soft" data-key="E"><i class="icon-s" data-icon="circle-pause"></i>En espera</button>
  <button hidden data-dots-item data-icon="printer" onclick="Mock.toast('Se mandó a imprimir', {ok: true})">Imprimir</button>
</template>
<main id="screen">
  <div class="card"><div class="card-body stack">
    <div class="hero"><span class="hero-label">Total</span><span class="hero-n num"><span class="peso">$</span>31.400</span></div>
    <button class="btn btn-primary lg block" data-key="C">Cobrar</button>
  </div></div>
</main>
<script src="../../app.js"></script>
<script src="../../kit/icons.js"></script>
<script src="../../kit/frame.js"></script>
<script>Mock.ready(function () { /* la pantalla */ });</script>
</body>
```

## Si algo no se ve bien

- **Un color fijo en el oscuro:** buscá `#` y `rgb(` en el `<style>` de la pantalla y cambialo
  por la variable (`references/tokens.md`).
- **La píldora de las pestañas mal puesta:** si cambiaste el texto o un número de una pestaña
  desde el JS, usá `Mock.setCount(id, n)` o llamá a `Mock.placeInk(true)`.
- **Un ícono vacío:** el nombre no está en `icons.js`; elegí otro de la lista o agregá su SVG de
  Lucide (licencia ISC) con el mismo formato.
- **La letra no es Kanit:** falta `theme.js` o `kit.css` en el `<head>`, o la ruta a `kit/` está mal.
- **Una paleta nueva:** `python <skill>/scripts/check_palette.py maqueta/kit/palettes/<id>.css`
  revisa los contrastes y que no falte ninguna variable; sumale su tarjetita a la muestra de
  colores (`references/palettes.md`, último paso).
- **Un error de «transition» en la consola al cambiar modo y paleta juntos:** la pantalla llama a
  `document.startViewTransition` por su cuenta; usá `MockTheme.set` y `MockPalette.set`, que hacen
  la fila de fundidos.

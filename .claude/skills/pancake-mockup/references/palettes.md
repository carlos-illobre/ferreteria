# Las paletas

Cuatro paletas, cada una con su claro y su oscuro. Todas usan **los mismos nombres de
variable** (`tokens.md`); una paleta solo cambia valores. Se eligen en vivo en el panel
«Estados», en la muestra de colores de la configuración (`components.md`, «La muestra de
colores»), con `?palette=<id>` en la dirección, o se fija la del proyecto con
`<html data-palette-default="clay">`. La de arranque es **Lavanda** (`lavender`); `pancake` y
`current`, sus nombres viejos, valen igual en la dirección, en lo guardado y en `data-palette-*`.
Cambiar de paleta es un fundido, como el modo.

| Id | Nombre | Carácter | Acción | Marca y lo elegido |
|---|---|---|---|---|
| `lavender` | Lavanda | La de PancakeSwap: lavanda, violeta y turquesa. La de arranque. | Turquesa, letra oscura | Violeta |
| `clay` | Arcilla | Cálida: crema, naranja y azul petróleo. Comercios, comida, oficios. | Naranja, letra oscura | Azul petróleo y marrón |
| `steel` | Acero | Fría y sobria: grises azulados y amarillo. Industria, logística, administración. | Amarillo, letra oscura | Azul y gris pizarra |
| `forest` | Bosque | De tierra: salvia, verde brote y verde bosque. Campo, salud, vivero. | Verde brote, letra oscura | Verde bosque |

Lavanda vive en `tokens.css` (claro) y `theme-dark.css` (oscuro), sin archivo propio; las otras, en
`palettes/<id>.css`, con dos bloques: `html[data-palette="<id>"]` y
`html[data-palette="<id>"][data-theme="dark"]`. Cada archivo lista sus contrastes arriba.

## Los valores principales

Las demás variables (los `-soft`, `-text`, sombras, vidrio) están en cada archivo.

Claro:

| Variable | Lavanda | Arcilla | Acero | Bosque |
|---|---|---|---|---|
| `--background` | `#F5F2FC` | `#FBF5EE` | `#F0F3F7` | `#F1F4EC` |
| `--surface` | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` |
| `--sunken` | `#EEEAF4` | `#F3EBE2` | `#E8EDF3` | `#E8EDE2` |
| `--border` | `#E7E3EB` | `#EDE3D9` | `#E1E6ED` | `#E2E7DB` |
| `--ink` | `#280D5F` | `#2E1B10` | `#13233A` | `#1B2B1F` |
| `--text-2` | `#6E629F` | `#83614C` | `#56667D` | `#596B5C` |
| `--text-3` | `#6E61A2` | `#7F6656` | `#606C81` | `#606E61` |
| `--brand` | `#7645D9` | `#1D6F8C` | `#2D5BD8` | `#2E6B4A` |
| `--brand-soft` | `#EFE8FD` | `#E3F0F4` | `#E6EDFD` | `#E3EFE6` |
| `--action` | `#1FC7D4` | `#F47B20` | `#FFC21A` | `#8BC53F` |
| `--action-strong` | `#0098A1` | `#E0691A` | `#D99A00` | `#74A82B` |
| `--on-action` | `#280D5F` | `#2E1B10` | `#13233A` | `#1B2B1F` |
| `--selected` | `#6E629F` | `#83614C` | `#56667D` | `#596B5C` |
| `--success` | `#31D0AA` | `#2EBD8A` | `#22B07D` | `#1FAE95` |
| `--urgent` | `#FFB237` | `#F5B21E` | `#F2851E` | `#F2B01E` |
| `--error` | `#ED4B9E` | `#E0405F` | `#E5484D` | `#D9434F` |

Oscuro:

| Variable | Lavanda | Arcilla | Acero | Bosque |
|---|---|---|---|---|
| `--background` | `#08060B` | `#0C0907` | `#07090D` | `#070A08` |
| `--surface` | `#27262C` | `#2A2420` | `#1F242C` | `#222823` |
| `--sunken` | `#372F47` | `#3A302A` | `#2A3240` | `#2C352D` |
| `--border` | `#383241` | `#3D342E` | `#2F3642` | `#313931` |
| `--ink` | `#F4EEFF` | `#FBF1E8` | `#EEF3FA` | `#EEF5EC` |
| `--text-2` | `#B8ADD2` | `#CDB4A2` | `#A9B6C9` | `#ADBDAE` |
| `--text-3` | `#9D97B1` | `#A99687` | `#8F9AAC` | `#8F9E90` |
| `--brand` | `#AB85FC` | `#55B6D6` | `#7A9CFF` | `#6CC497` |
| `--brand-soft` | `#33294D` | `#1C3540` | `#222D4A` | `#1E3A2B` |
| `--action` | `#1FC7D4` | `#F7892F` | `#FFC21A` | `#9AD14B` |
| `--action-strong` | `#0098A1` | `#DC7420` | `#D99A00` | `#74A82B` |
| `--on-action` | `#191326` | `#24150B` | `#13233A` | `#16230F` |
| `--selected` | `#6B55B5` | `#8E5E42` | `#4D5D7C` | `#4D6B55` |
| `--success` | `#31D0AA` | `#34C892` | `#2FC48E` | `#2FC4A8` |
| `--urgent` | `#FFB237` | `#F5B21E` | `#F59A3C` | `#F2B01E` |
| `--error` | `#ED4B9E` | `#EF5A75` | `#F0646A` | `#EF5A66` |

Las señales llenas (`--success`, `--urgent`, `--error`) cambian poco entre paletas: un verde,
un ámbar y un rojo o rosa que se reconozcan siempre. Los colores de medio de pago
(`--pay-*`) son **iguales en todas** las paletas.

## Los contrastes (claro / oscuro)

Medidos con la fórmula de WCAG 2.x. `scripts/check_palette.py` los recalcula.

| Par | Mínimo | Lavanda | Arcilla | Acero | Bosque |
|---|---|---|---|---|---|
| Texto / tarjeta | 7 | 16.0 / 13.2 | 16.4 / 13.7 | 15.8 / 14.0 | 14.9 / 13.5 |
| Texto / fondo | 7 | 14.5 / 17.8 | 15.1 / 17.8 | 14.2 / 17.9 | 13.4 / 17.9 |
| Texto / campo | 7 | 13.5 / 11.2 | 13.9 / 11.5 | 13.4 / 11.6 | 12.5 / 11.4 |
| Secundario / tarjeta | 4.5 | 5.4 / 7.1 | 5.6 / 7.8 | 5.8 / 7.6 | 5.7 / 7.6 |
| Secundario / fondo | 4.5 | 4.9 / 9.6 | 5.1 / 10.1 | 5.3 / 9.7 | 5.1 / 10.1 |
| Secundario / campo | 4.5 | 4.5 / 6.0 | 4.7 / 6.5 | 5.0 / 6.3 | 4.8 / 6.4 |
| Apagado / tarjeta | 4.5 | 5.4 / 5.4 | 5.3 / 5.4 | 5.3 / 5.5 | 5.4 / 5.3 |
| Apagado / fondo | 4.5 | 4.9 / 7.2 | 4.9 / 7.0 | 4.8 / 7.0 | 4.8 / 7.1 |
| Apagado / campo | 4.5 | 4.5 / 4.5 | 4.5 / 4.5 | 4.5 / 4.5 | 4.5 / 4.5 |
| Letra / acción | 4.5 | 7.8 / 8.8 | 6.0 / 7.2 | 9.8 / 9.8 | 7.2 / 9.0 |
| Letra / acción apretada | 4.5 | 4.6 / 5.2 | 4.8 / 5.5 | 6.4 / 6.4 | 5.2 / 5.8 |
| Letra / elegido | 4.5 | 5.4 / 5.8 | 5.6 / 5.5 | 5.8 / 6.6 | 5.7 / 5.9 |
| Letra / marca | 4.5 | 5.8 / 6.5 | 5.7 / 7.4 | 5.8 / 7.0 | 6.3 / 8.1 |
| Letra / flotante | 4.5 | 16.0 / 10.6 | 16.4 / 10.7 | 15.8 / 10.4 | 14.9 / 10.1 |
| Marca / tarjeta | 4.5 | 5.8 / 5.4 | 5.7 / 6.6 | 5.8 / 6.0 | 6.3 / 7.2 |
| Marca / campo | 4.5 | 4.9 / 4.5 | 4.8 / 5.5 | 5.0 / 4.9 | 5.3 / 6.0 |
| Marca como texto / tarjeta | 4.5 | 6.8 / 7.3 | 6.9 / 8.7 | 6.9 / 8.0 | 7.1 / 9.1 |
| Acción como texto / tarjeta | 4.5 | 5.4 / 9.3 | 5.7 / 7.9 | 6.0 / 11.0 | 5.6 / 10.1 |
| Bien (texto) / tarjeta | 4.5 | 5.4 / 9.2 | 5.3 / 9.1 | 5.3 / 9.2 | 5.7 / 9.0 |
| Aviso (texto) / tarjeta | 4.5 | 5.3 / 9.8 | 6.1 / 10.0 | 5.8 / 8.9 | 6.1 / 9.9 |
| Mal (texto) / tarjeta | 4.5 | 5.6 / 6.4 | 6.1 / 7.1 | 5.8 / 7.2 | 6.3 / 6.9 |
| Bien (texto) / su fondo | 4.5 | 4.9 / 8.1 | 4.8 / 8.0 | 4.7 / 8.0 | 5.0 / 8.1 |
| Aviso (texto) / su fondo | 4.5 | 4.8 / 8.6 | 5.6 / 8.6 | 5.2 / 7.8 | 5.6 / 8.6 |
| Mal (texto) / su fondo | 4.5 | 4.9 / 6.2 | 5.2 / 6.7 | 5.0 / 6.8 | 5.3 / 6.8 |

Por qué esos mínimos: 7:1 para el texto principal (se lee de lejos, en un mostrador, con luz
de día); 4.5:1 para **toda otra letra**, también la apagada (`--text-3`), y contra todo lo que
puede tener detrás: el fondo, la tarjeta y un campo. La única que queda por debajo, a propósito,
es la de un botón apagado (`--disabled-text`). La marca (`--brand`) se mide también como texto,
porque lo es en `.btn`, `.btn-soft`, los enlaces y los segmentos, sobre la tarjeta y sobre un campo.

Lo que se ajustó para llegar:

- **El secundario de Lavanda** (`--text-2`) pasó a `#6E629F`: 4.9:1 sobre el fondo, 5.4:1 sobre la
  tarjeta y 4.5:1 sobre un campo (`#6F63A0` daba 4.46:1 sobre un campo). Lo elegido en un
  interruptor (`--selected`) lo sigue, con letra blanca a 5.4:1.
- **El texto apagado** (`--text-3`) de las cuatro, en los dos modos: daba de 3.1 a 4.0:1. Como un
  campo es lo más oscuro (en claro) o lo más claro (en oscuro) que tiene detrás, quedó casi en el
  tono del secundario: la diferencia entre los dos niveles la hacen el tamaño (12 a 13 px contra
  14 a 15) y el peso, no el color.
- **El violeta de Lavanda en oscuro** (`--brand`) pasó de `#A881FC` a `#AB85FC`: 4.5:1 sobre un campo.
- **El verde y el turquesa como texto** en Lavanda clara: `--success-text` `#0D795C` y
  `--action-text` `#00767E`.

## Cómo armar una quinta paleta sin romper el estilo

1. **Copiá la más parecida.** `cp kit/palettes/steel.css kit/palettes/<id>.css` y cambiá el
   `<id>` en los dos selectores y en el comentario de arriba.
2. **Elegí dos colores, no más:**
   - **La acción** (`--action`, `--action-strong`, `--action-soft`, `--action-text`): el único
     color fuerte de cada pantalla. Tiene que ser el más llamativo de la paleta y no parecerse a
     ninguna señal (un verde de acción confunde con «bien»; un rojo, con «error»).
   - **La marca** (`--brand`, `--brand-2`, `--brand-soft`, `--brand-text`): lo secundario de
     color, más tranquilo que la acción. `--selected` (la píldora de las pestañas) suele ser
     la marca o un neutro de su familia, más apagado.
3. **La letra sobre la acción** (`--on-action`): probá blanco y el `--ink`, y quedate con el que
   pase 4.5:1 **también sobre `--action-strong`**. Casi todos los colores vivos y claros
   (turquesa, amarillo, verde brote, naranja) piden letra oscura: con blanco dan 1.6 a 2.7:1.
4. **Los neutros, teñidos de la marca** (y `--text-3` a 4.5:1 también sobre `--sunken`, aunque
   quede cerca de `--text-2`): `--background`, `--sunken`, `--border`, `--rule` y los
   textos (`--ink`, `--text-2`, `--text-3`) llevan un poco del tono de la marca, nunca gris puro.
   `--surface` queda blanco en claro. En oscuro: fondo casi negro, tarjeta unos puntos más
   clara, campo un poco más clara que la tarjeta.
5. **El oscuro no es el claro invertido.** La acción puede quedar igual o un poco más clara; la
   marca se aclara (un violeta `#7645D9` pasa a `#A881FC`); los `-soft` pasan a fondos oscuros
   del mismo tono; los `-text` se aclaran; `--shadow-field` va en `none` y las sombras se oscurecen.
6. **Las señales:** ajustá solo lo que haga falta para que no choquen con la acción ni con la
   marca, y que sus `-text` lleguen a 4.5:1 sobre la tarjeta y sobre su `-soft`.
7. **Los colores fijos con significado (`--pay-*` u otros del rubro) no se tocan:** se copian
   tal cual de `tokens.css` (claro) y `theme-dark.css` (oscuro).
8. **Revisá:**
   ```bash
   python <skill>/scripts/check_palette.py maqueta/kit/palettes/<id>.css
   ```
   Lista cada contraste contra su mínimo y las variables que faltan. Tiene que decir «Todo alcanza».
9. **Sumala a la lista** en cada página (o en una sola si todas comparten el `<head>`):
   `<html lang="es" data-palette-list="lavender:Lavanda,clay:Arcilla,<id>:Su nombre">`. Una
   paleta que no está en la lista no se puede elegir.
10. **Dale su tarjetita en la muestra de colores:** dos líneas al final de la sección «La muestra
    de colores» de `kit.css`, una clara y una oscura, con sus valores escritos (es la única pieza
    con colores fijos, porque enseña las otras paletas):
    ```css
    .pal-sw[data-v="<id>"] { --s-bg: …; --s-card: …; --s-border: …; --s-ink: …; --s-text: …; --s-brand: …; --s-act: …; }
    html[data-theme="dark"] .pal-sw[data-v="<id>"] { … los mismos, del bloque oscuro … }
    ```
    Son `--background`, `--surface`, `--border`, `--ink`, `--text-2`, `--brand` y `--action` de la
    paleta. Sin esas líneas, la tarjetita muestra los colores de la paleta puesta.
11. **Mirala en las capturas,** clara y oscura:
    `python <skill>/scripts/screenshots.py maqueta/desktop maqueta/phone --palette <id> --out maqueta/capturas`.
    Buscá: que la acción sea lo primero que se ve, que la píldora elegida se distinga, y que los
    avisos de atención y error no se confundan con la acción.

Si la marca de la persona ya tiene un color, ese va a `--brand`; la acción se elige aparte, más
vivo y de otro tono (complementario o vecino). Si la persona quiere su color como acción, que
sea la acción, y la marca pasa a un neutro de esa familia.

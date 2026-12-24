# ADR-0009 — Un componente para celular y computadora

- **Estado:** Aceptado (diseño de UI)
- **Fecha:** 2026-12-13
- **Requerimientos relacionados:** RNF-06; ADR-0036; Constitución 2.1.3

## Contexto
La aplicación tiene vista de computadora (1280–1920 px, fuente de verdad visual) y de celular
(360–430 px). Los anchos intermedios están fuera del MVP.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **Un componente; distribución por CSS** | Un solo código; sin costo al cambiar el tamaño | — |
| Componentes separados por dispositivo | Libertad total en cada uno | Doble código; la función se separa entre dispositivos |
| Decidir todo con JS (`useViewport` en todos lados) | Un solo mecanismo | Vuelve a dibujar al cambiar el tamaño; el CSS lo resuelve sin costo |

## Decisión
- **Un solo componente por pantalla y por pieza.** La distribución cambia con CSS: hasta **899 px**,
  celular; desde **900 px**, computadora. El corte vive una sola vez en los tokens.
- Donde la diferencia es de **interacción** y no de distribución, el componente del kit (`src/modules/ui-kit/`) tiene dos
  formas y elige con el hook único `useViewport()`: ventana u hoja de abajo (`Overlay`), menú lateral o
  barra de abajo (`createFrame`), menú desplegable u hoja (`Menu`).
- Si la vista de celular contradice a la de computadora, manda la de computadora; la del celular se
  rehace con los mismos componentes.

## Justificación
- **Agentes:** una función, un componente; nada se separa por dispositivo.
- **CPU:** el CSS cambia la distribución sin volver a dibujar.

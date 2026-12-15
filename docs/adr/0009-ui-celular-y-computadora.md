# ADR-0009 — Un componente para celular y computadora

- **Estado:** Aceptado (diseño arquitectónico de UI).
  Lo que dice de la maqueta como referencia vigente vale para la aplicación aprobada (ADR-0015).
- **Fecha:** 2026-12-13
- **Requerimientos relacionados:** ADR-0002; Constitución 2.1.3

## Contexto
La maqueta tiene una versión de computadora (1280–1920 px, fuente de verdad visual) y otra de celular
(360–430 px). Los anchos intermedios están fuera del MVP.

## Decisión
- **Un solo componente por pantalla y por pieza.** La distribución cambia con CSS: hasta **899 px** es
  celular; desde **900 px**, computadora. El corte vive una sola vez en los tokens.
- Donde la diferencia es de **interacción** y no de distribución, el componente de `lib/ui` tiene dos
  formas y elige una con el hook único `useViewport()`: ventana o hoja de abajo (`Overlay`), menú
  lateral o barra de abajo (`AppFrame`), menú desplegable u hoja (`Menu`).
- Si la maqueta del celular contradice a la de computadora, manda la de computadora; la del celular se
  rehace con los mismos componentes.
- El panel «Estados» y el selector Computadora/Celular de la maqueta **no existen** en la aplicación.

## Alternativas consideradas
| Alternativa | Pros | Contras |
|---|---|---|
| Componentes separados por dispositivo | Libertad total en cada uno | Doble código; la función se separa entre dispositivos |
| Decidir todo con JS (`useViewport` en todos lados) | Un solo mecanismo | Vuelve a dibujar al cambiar el tamaño; el CSS lo resuelve sin costo |

## Consecuencias
- Las diferencias del celular con su maqueta se aceptan si salen de usar el mismo componente.

# ADR-0014 — Animaciones: cualquier propiedad que mejore la experiencia

- **Estado:** Aceptado (construcción)
- **Fecha:** 2026-12-14
- **Requerimientos relacionados:** lineamientos de UX, «Movimiento»; RF-CF-01

## Contexto
Para el responsable las animaciones son muy importantes (por ejemplo, el número que cambia titila con el
color de la marca) y no pueden quedar limitadas a las propiedades más baratas de dibujar.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **Cualquier propiedad** | Permite todos los efectos que pide el responsable | Algunas propiedades cuestan más de dibujar |
| Solo `transform` y `opacity` | Lo más barato de dibujar | No permite el titileo de color ni otros efectos pedidos |

## Decisión
- Se puede animar cualquier propiedad (color, sombra, tamaño, fondo…) donde mejore la experiencia, y se
  buscan lugares nuevos donde una animación sume.
- Sin View Transitions, salvo el fundido al cambiar el modo o la paleta (ADR-0007).
- Todo se apaga desde Configuración (RF-CF-01) y con `prefers-reduced-motion`.
- Cambiar un valor no vuelve a armar la pantalla ni repite las entradas.

## Justificación
- Decisión del responsable: la experiencia pesa más que el costo de dibujo, que se controla en el
  celular.

## Lo que se pierde
- Una animación de una propiedad cara (tamaño, sombra) se prueba en el celular para que no se trabe.

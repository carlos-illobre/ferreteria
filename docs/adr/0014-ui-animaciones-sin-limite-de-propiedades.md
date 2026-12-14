# ADR-0014 — Animaciones: cualquier propiedad que mejore la experiencia

- **Estado:** Aceptado (construcción). Reemplaza la parte de movimiento de ADR-0007.
- **Fecha:** 2026-12-14
- **Requerimientos relacionados:** ADR-0007; lineamientos de UX, «Movimiento»; RF-CF-01

## Contexto
ADR-0007 limitó las animaciones a `transform` y `opacity`, porque son las más baratas de dibujar. En la
revisión de T2, el responsable pidió que el número que cambia titile con el color de la marca, como en
la maqueta, y dijo que las animaciones son muy importantes y no pueden quedar limitadas a esas dos.

## Decisión
Se puede animar cualquier propiedad (color, sombra, tamaño, fondo…) donde mejore la experiencia, y se
buscan lugares nuevos donde una animación sume. Se mantiene:
- todo se apaga desde Configuración (RF-CF-01) y con `prefers-reduced-motion`;
- cambiar un valor no vuelve a armar la pantalla ni repite las entradas.

## Alternativas consideradas
| Alternativa | Pros | Contras |
|---|---|---|
| Solo `transform` y `opacity` | Lo más barato de dibujar | No permite el titileo de color de la maqueta ni otros efectos que pide el responsable |

## Consecuencias
- Una animación de una propiedad cara (tamaño, sombra) se prueba en el celular para que no se trabe.

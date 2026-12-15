# ADR-0013 — Íconos: los SVG de la maqueta

- **Estado:** Aceptado (construcción). Reemplaza la parte de íconos de ADR-0006.
  Lo que dice de la maqueta como referencia vigente vale para la aplicación aprobada (ADR-0015).
- **Fecha:** 2026-12-14
- **Requerimientos relacionados:** ADR-0006; Constitución 2.1.2

## Contexto
ADR-0006 eligió `lucide-preact` para los íconos. Al construir T1, la versión 1.91 de ese paquete
dibuja varios íconos distinto que la maqueta, que usa Lucide 0.460 (`kit/icons.js`), y no tiene
`triangle-alert`. Con esos íconos, las pantallas no pueden ser idénticas a la maqueta.

## Decisión
Los íconos son los SVG de la maqueta (Lucide, licencia ISC), copiados en
`src/frontend/lib/ui/Icon/iconPaths.ts` y dibujados por el componente `Icon`. Se saca
`lucide-preact` de las dependencias. Un ícono nuevo se agrega a ese archivo, con el mismo formato.

## Alternativas consideradas
| Alternativa | Pros | Contras |
|---|---|---|
| `lucide-preact` 1.91 | Íconos nuevos sin copiar nada | Dibujos distintos de la maqueta: no llega a 0 píxeles |
| Fijar una versión vieja de `lucide-preact` | Mismos dibujos | Paquete viejo solo por los íconos; igual hay que verificar uno por uno |

## Consecuencias
- Solo se incluyen los íconos que se usan, sin depender de que el build descarte los demás.
- Actualizar los íconos a una versión nueva de Lucide es una decisión aparte, que cambia la maqueta.

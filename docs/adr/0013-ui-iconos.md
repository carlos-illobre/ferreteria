# ADR-0013 — Íconos: SVG de Lucide copiados en el código

- **Estado:** Aceptado (construcción)
- **Fecha:** 2026-12-14
- **Requerimientos relacionados:** Constitución 2.1.2

## Contexto
Los íconos del diseño aprobado son de Lucide 0.460 (licencia ISC). `lucide-preact` 1.91 dibuja varios
distinto y no tiene `triangle-alert`.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **Copiar los SVG en el código** | Iguales a lo aprobado; solo los que se usan | Un ícono nuevo se copia a mano |
| `lucide-preact` 1.91 | Íconos nuevos sin copiar nada | Dibujos distintos de lo aprobado |
| Fijar una versión vieja de `lucide-preact` | Mismos dibujos | Paquete viejo solo por los íconos; igual hay que verificar uno por uno |

## Decisión
Los íconos son los SVG de Lucide 0.460, copiados en `src/modules/ui-kit/client/ui/Icon/iconPaths.ts` (y
`morePaths.ts` y `auditPaths.ts`, que lo parten para que cada archivo sea corto) y dibujados por el componente `Icon`.
Sin `lucide-preact`. Un ícono nuevo se agrega ahí, con el mismo formato. Su aviso de licencia está en
`src/modules/ui-kit/THIRD-PARTY.md`.

## Justificación
- **Datos:** solo se incluyen los íconos que se usan, sin depender de que el build descarte los demás.
- **RNF-02:** el diseño aprobado no cambia.

## Se revisa si
Se quiere pasar a una versión nueva de Lucide: es una decisión aparte, que cambia el diseño aprobado.

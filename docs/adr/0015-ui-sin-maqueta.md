# ADR-0015 — Sin maqueta: la aplicación aprobada es la referencia visual

- **Estado:** Aceptado (construcción). Reemplaza ADR-0010 y el punto 2 de ADR-0011.
- **Fecha:** 2026-12-15
- **Requerimientos relacionados:** Constitución 2.1.2 y 2.1.3; ADR-0010, ADR-0011

## Contexto
ADR-0010 dejó la maqueta, el comparador (`tools/mockup-diff/`) y `?case=` como algo provisorio, hasta
que el responsable aprobara los componentes. El responsable los aprobó. Mantener dos versiones de
cada pantalla (maqueta y aplicación) ya no suma: cada cambio habría que hacerlo dos veces.

## Decisión
- Se borran la maqueta (`docs/ux/maqueta/`), su publicación, el comparador y `?case=`.
- La **aplicación aprobada** es la referencia visual; la vista de computadora es la fuente de verdad
  (Constitución 2.1.3). Un cambio visual que se aparte de lo aprobado se muestra antes al responsable.
- En los ADR anteriores, donde «la maqueta» aparece como referencia vigente, vale la aplicación
  aprobada.
- **Publicación (reemplaza el punto 2 de ADR-0011):** `main` se publica en la raíz de GitHub Pages
  (https://carlos-illobre.github.io/ferreteria/) y cada rama en `ramas/<rama>/`. La dirección vieja
  `app/` lleva a la raíz. Al recargar una pantalla interna se vuelve a la misma pantalla.

## Alternativas consideradas
| Alternativa | Pros | Contras |
|---|---|---|
| Mantener la maqueta como referencia | Queda el diseño original a mano | Cada cambio se hace dos veces o la maqueta queda vieja y confunde |
| Dejar `main` en `app/` | Sin cambios en la publicación | La dirección principal del sitio mostraría la maqueta borrada o nada |

## Consecuencias
- La historia de la maqueta queda en git.
- Ya se pueden escribir las pruebas unitarias que ADR-0010 dejaba para después de la aprobación.

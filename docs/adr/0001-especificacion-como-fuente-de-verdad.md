# ADR-0001 — Especificación en Markdown dentro del repo como fuente de verdad (SDD)

- **Estado:** Preliminar (OK): se revisa en el diseño arquitectónico
- **Fecha:** 2026-12-11

## Contexto
El proyecto sigue una versión adaptada de Spec-Driven Development: el código debe poder
descartarse y reimplementarse a partir de la documentación. La documentación tiene que poder
revisarse, comentarse y versionarse igual que el código.

## Decisión
- Toda la especificación vive en `docs/` como Markdown, en el mismo repositorio que el código.
- Diagramas en **Mermaid** (texto versionable que GitHub renderiza).
- Cada artefacto tiene un identificador estable (`RF-`, `RNF-`, `CU-`, `ADR-`, `Q-`)
  para poder trazar requerimiento → caso de uso → tarea → código → prueba.
- Los cambios entran por branches chicos y descriptivos revisados antes de llegar a `main`.

## Alternativas consideradas
| Alternativa | Pros | Contras |
|---|---|---|
| Wiki de GitHub | Edición rápida | No se revisa por PR; se desincroniza del código |
| Google Docs / Notion | Cómodo para no técnicos | Fuera del repo; sin trazabilidad con el código |

## Consecuencias
- La especificación se revisa con el mismo flujo que el código (PR + comentarios).
- Requiere disciplina: un cambio de comportamiento sin actualizar `docs/` se considera incompleto.

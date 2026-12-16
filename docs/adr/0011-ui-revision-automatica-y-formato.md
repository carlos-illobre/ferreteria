# ADR-0011 — Revisión automática y formato del código

- **Estado:** Aceptado (diseño de UI)
- **Fecha:** 2026-12-13
- **Requerimientos relacionados:** Constitución 2.1.2 y art. 12; ADR-0008

## Contexto
El artículo 12 pide que los límites del código los verifique una herramienta; `pnpm lint` y
`pnpm typecheck` solo valen si corren siempre, no donde alguien se acuerde.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **Revisión en GitHub en cada PR + Prettier** | Nadie tiene que acordarse | — |
| Revisar solo en la máquina del agente | Sin configuración | Una regla que nadie hace cumplir se termina rompiendo |
| Formato a mano según las convenciones | Una herramienta menos | Diferencias de espacios que ensucian los diffs y gastan tokens |

## Decisión
1. **Revisión automática en cada PR** que toque código: una acción de GitHub corre `pnpm lint`,
   `pnpm typecheck`, la verificación de formato y `pnpm build`. Si algo falla, el PR queda en rojo antes
   de la revisión. Lo mismo corre local con `pnpm check`.
2. **Formato automático:** Prettier deja todo el código con el mismo estilo; el que no lo respeta no pasa
   el punto 1. No toca `docs/` ni los Markdown.

## Justificación
- **Agentes:** un PR en verde ya cumple los límites del artículo 12; la revisión del responsable se
  concentra en lo visual y en el comportamiento.

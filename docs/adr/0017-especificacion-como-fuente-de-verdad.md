# ADR-0017 — Especificación en Markdown dentro del repo como fuente de verdad

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** Constitución art. 1, 10 y 12

## Contexto
La especificación funcional, el contrato entre frontend y backend y el modelo de datos tienen que estar
donde un agente los encuentre sin herramientas externas.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **Markdown en `docs/` + contrato y esquema como código en el repo** | Se revisa por PR junto al código; un agente lo lee con las mismas herramientas; el código no se desincroniza de sí mismo | Requiere disciplina para actualizar `docs/` |
| Contrato en OpenAPI/JSON Schema escrito aparte | Estándar; genera clientes | Un segundo lugar para cada tipo; código generado que hay que regenerar (art. 12.5) |
| Wiki, Notion o Google Docs | Cómodo para personas | Fuera del repo; sin trazabilidad; un agente necesita otra herramienta |

## Decisión
1. La especificación funcional vive en `docs/` (Markdown, diagramas en Mermaid, identificadores estables
   `RF-`, `RNF-`, `CU-`, `ADR-`, `Q-`).
2. El **contrato** frontend–backend son los tipos de `src/shared/<feature>/types.ts` (ADR-0008); el
   **esquema de la base** son las migraciones (ADR-0022). No se duplican en `docs/`: `docs/` describe qué
   hace el sistema; el código, la forma exacta de los datos.
3. Los cambios entran por branches revisados (Constitución art. 8).

## Justificación
- **Agentes:** un solo lugar por cada cosa; se busca con grep; cero herramientas extra.
- **KISS y costo:** sin generadores ni documentos paralelos; nada que pagar.

## Lo que se pierde
- Una persona no técnica no puede leer el contrato en `docs/`: lo lee en los tipos.
- Un cambio de comportamiento sin actualizar `docs/` queda incompleto (art. 1.2): se controla en la
  revisión del PR.

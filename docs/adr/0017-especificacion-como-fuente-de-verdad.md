# ADR-0017 — Especificación en Markdown dentro del repo como fuente de verdad

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** Constitución art. 1, 10 y 12
- **Reemplaza:** ADR-0001 (preliminar)

## Contexto
ADR-0001 dejó la especificación en `docs/` como Markdown. Con el backend aparecen dos cosas más que
especificar: el **contrato** entre el frontend y el backend y el **modelo de datos**. Hay que decidir
dónde viven para que un agente los encuentre sin herramientas externas.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| Markdown en `docs/` + contrato y esquema **como código** en el repo | Se revisa por PR junto al código; un agente lo lee con las mismas herramientas; el código no se desincroniza de sí mismo | Requiere disciplina para actualizar `docs/` |
| Contrato en OpenAPI/JSON Schema escrito aparte | Estándar; genera clientes | Un segundo lugar para cada tipo; código generado que hay que regenerar (art. 12.5) |
| Wiki, Notion o Google Docs | Cómodo para personas | Fuera del repo; sin trazabilidad; un agente necesita otra herramienta para leerlo |

## Decisión
1. La especificación funcional sigue en `docs/` (Markdown, diagramas en Mermaid, identificadores
   estables `RF-`, `RNF-`, `CU-`, `ADR-`, `Q-`).
2. El **contrato** frontend–backend son los tipos de `src/shared/<feature>/types.ts` (ADR-0008); el
   **esquema de la base** son las migraciones (ADR-0022). No se duplican en `docs/`: `docs/` describe
   qué hace el sistema; el código, la forma exacta de los datos.
3. Los cambios entran por branches revisados (Constitución art. 8).

## Justificación
- **Agentes:** un solo lugar por cada cosa; se busca con grep; cero herramientas extra.
- **KISS:** sin generadores de código ni documentos paralelos.
- **Costo:** nada.

## Lo que se pierde
- Una persona no técnica no puede leer el contrato en `docs/`: lo lee en los tipos.
- Un cambio de comportamiento sin actualizar `docs/` queda incompleto (art. 1.2): se controla en la
  revisión del PR.

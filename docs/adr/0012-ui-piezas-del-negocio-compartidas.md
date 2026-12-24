# ADR-0012 — Piezas del negocio compartidas entre funcionalidades

- **Estado:** Aceptado (planificación)
- **Fecha:** 2026-12-13
- **Requerimientos relacionados:** ADR-0008; Constitución art. 12

## Contexto
Varias pantallas usan piezas que conocen el negocio y por eso no pueden ir al kit (`src/modules/ui-kit/`, ADR-0055): el buscador de
productos, escanear un código, la fórmula del precio, el selector de proveedor, el formulario de
cliente, el calendario. Una funcionalidad no importa de otra (ADR-0008).

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **`src/frontend/domain/`** | El nombre dice el criterio: conoce el negocio | Una carpeta más |
| Ponerlas en `app/` | No suma carpetas | `app` deja de ser solo el marco |
| Una funcionalidad «products» que las otras importan | Todo lo del producto junto | Rompe «una funcionalidad no importa de otra»; dependencias cruzadas |
| Llamarla `components/` | Nombre conocido | Ya hay componentes en el kit (`src/modules/ui-kit/`) y en cada funcionalidad; no dice el criterio y también tiene datos de prueba |
| Copiarlas en cada funcionalidad | Sin dependencias | La misma regla en varios lugares (art. 12.5) |

## Decisión
`src/frontend/domain/`:
- **Qué va:** componentes y hooks del negocio que usan dos o más funcionalidades, una carpeta por pieza
  (`domain/ProductFinder/`, `domain/PriceFormula/`…).
- **Dependencias:** importa de `lib`, `shared` y los módulos, nunca de `app` ni de `features`; las funcionalidades y
  `app` importan de `domain`. Lo verifica ESLint.
- **Cuándo se crea una pieza:** con la primera pantalla que la usa, y solo si la aplicación aprobada
  muestra que la usa una segunda.
- **Datos:** los mocks que comparten varias funcionalidades viven en `domain/mocks/`.

## Justificación
- **Agentes:** una pantalla se trabaja leyendo su carpeta en `features` y las piezas de `domain` que usa;
  cada regla en un solo lugar.

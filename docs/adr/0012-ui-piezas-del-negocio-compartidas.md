# ADR-0012 — Piezas del negocio compartidas entre funcionalidades

- **Estado:** Aceptado (planificación).
  Lo que dice de la maqueta como referencia vigente vale para la aplicación aprobada (ADR-0015).
- **Fecha:** 2026-12-13
- **Requerimientos relacionados:** ADR-0008; Constitución art. 12

## Contexto
Al planificar la construcción aparecieron piezas que usan varias pantallas y que conocen el
negocio, por lo que no pueden ir a `lib`:
- el buscador de productos (Vender, Inventario, Pedido);
- escanear un código (Vender, Productos, Inventario, Pedido);
- la fórmula del precio (Vender, Productos, Ficha de producto);
- el selector de proveedor (Productos, Historial, Pedidos, Facturas);
- el formulario de cliente (Clientes, Cliente);
- el calendario (Pedido, Caja, Facturas).

ADR-0008 prohíbe que una funcionalidad importe de otra y solo ofrece `lib` (que no conoce el
negocio) o `app` (el marco) para lo compartido.

## Decisión
Se agrega `src/frontend/domain/`:
- **Qué va:** componentes y hooks del negocio que usan dos o más funcionalidades, con una carpeta
  por pieza (`domain/ProductFinder/`, `domain/PriceFormula/`…).
- **De dónde puede importar:** de `lib` y de `shared`, nunca de `app` ni de `features`. Las
  funcionalidades y `app` sí pueden importar de `domain`.
- **Cuándo se crea una pieza:** con la primera pantalla que la usa, y solo si la maqueta muestra
  que la usa una segunda.
- **Datos:** los mocks que una pieza necesita (productos, proveedores) viven en
  `domain/mocks/`, porque los comparten varias funcionalidades.

## Alternativas consideradas
| Alternativa | Pros | Contras |
|---|---|---|
| Ponerlas en `app/` | No suma carpetas | `app` deja de ser solo el marco: rutas y piezas del negocio mezcladas |
| Una funcionalidad «products» que las otras importan | Todo lo del producto junto | Rompe la regla «una funcionalidad no importa de otra» y crea dependencias cruzadas |
| Llamarla `components/` | Nombre conocido | Ya hay componentes en `lib/ui` y en cada funcionalidad: tres carpetas con el mismo sentido. El nombre no dice el criterio (conoce el negocio) y la carpeta también tiene datos de prueba. |
| Copiarlas en cada funcionalidad | Sin dependencias | La misma regla en varios lugares (art. 12.5) |

## Consecuencias
- ESLint suma la regla de dependencias de `domain` en la primera tarea de la construcción.
- Un agente que trabaja en una pantalla lee su carpeta en `features` y las piezas de `domain` que usa.

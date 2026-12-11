# Ferrebress

Sistema web de gestión de inventario, ventas y compras para una ferretería de barrio.

El proyecto se desarrolla con una versión adaptada de **SDD (Spec-Driven Development)**: la
especificación es la fuente de verdad y el código se deriva de ella. Cualquier implementación
debe poder descartarse y rehacerse a partir de `docs/`.

Las reglas que gobiernan el proyecto y prevalecen sobre todo lo demás están en la
[**Constitución**](docs/constitucion.md).

## Estructura de la documentación

| Carpeta | Contenido | Estado |
|---|---|---|
| `docs/analisis/` | Entendimiento del negocio y preguntas abiertas del relevamiento | En curso |
| `docs/requerimientos/` | Requerimientos funcionales (RF) y no funcionales (RNF) | Pendiente |
| `docs/casos-de-uso/` | Casos de uso agrupados por etapa | Pendiente |
| `docs/plan/` | Hitos, tareas y seguimiento del proyecto | Pendiente |
| `docs/adr/` | Decisiones técnicas (Architecture Decision Records) | En curso |
| `docs/ux/` | Maquetas y lineamientos UI/UX | Etapa siguiente |
| `proceso-sdd/` | Registro genérico del proceso de desarrollo (experimento SDD), independiente del producto | En curso |

## Etapas

1. **Análisis** (actual): relevamiento → requerimientos → casos de uso → plan de proyecto.
2. **UI/UX**: maquetas de pantallas.
3. **Desarrollo** por hitos.

## Ambientes

- `main`: ambiente de pruebas (único ambiente por ahora).
- Todo el trabajo llega a `main` mediante branches chicos y descriptivos, revisados antes del merge.

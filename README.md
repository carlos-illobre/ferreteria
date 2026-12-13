# Ferrebress

Sistema web de gestión de inventario, ventas y compras para una ferretería de barrio.

El proyecto se desarrolla con una versión adaptada de **SDD (Spec-Driven Development)**: la
especificación es la fuente de verdad y el código se deriva de ella. Cualquier implementación
debe poder descartarse y rehacerse a partir de `docs/`.

Las reglas que gobiernan el proyecto y prevalecen sobre todo lo demás están en la
[**Constitución**](docs/constitucion.md).

## Estructura de la documentación

| Ruta | Contenido |
|---|---|
| `docs/constitucion.md` | Reglas del proyecto (prevalecen sobre todo) |
| `docs/vision.md` | Problema, objetivo, usuarios, alcance del MVP y glosario |
| `docs/requerimientos/` | Requerimientos funcionales por módulo |
| `docs/casos-de-uso/` | Casos de uso: unidades de trabajo para agentes, dependencias y olas de trabajo en paralelo |
| `docs/analisis/preguntas-pendientes.md` | Preguntas abiertas (documento vivo) |
| `docs/analisis/muestras/` | Listas de precios reales y análisis de sus formatos |
| `docs/adr/` | Decisiones técnicas (preliminares hasta el diseño arquitectónico) |
| `docs/ux/` | Referencias y maquetas de UI/UX |
| `docs/plan/` | Plan de construcción: tareas, orden y dependencias |
| `proceso-sdd/` | Registro genérico del proceso de desarrollo (experimento SDD) |

## Etapas

1. **Análisis**: requerimientos → casos de uso.
2. **UI/UX**: mapa de pantallas → maquetas (terminada; la de computadora es la fuente de verdad visual).
3. **Diseño arquitectónico de UI** (terminada): tecnologías y organización de la biblioteca de componentes, sin backend.
4. **Planificación** (terminada): tareas de la construcción, su orden y sus dependencias (`docs/plan/`).
5. **Construcción del frontend** (actual): componentes y pantallas idénticos a la maqueta, con datos de prueba.
6. Las etapas siguientes se definen al terminar estas.

## Ambientes

- `main`: ambiente de pruebas (único ambiente por ahora).
- Cada tarea se trabaja en un branch descriptivo con commits chicos y llega a `main` por un PR
  que se abre al terminar la tarea (Constitución, art. 8).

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

## Frontend

Necesita Node 22 y pnpm 10 (`corepack enable`).

| Comando | Qué hace |
|---|---|
| `pnpm install` | Instala las dependencias |
| `pnpm dev` | Levanta la aplicación en `http://localhost:5173` |
| `pnpm check` | Corre lo mismo que la revisión automática de cada PR: lint, tipos, formato, build y peso |
| `pnpm format` | Deja el código con el formato del proyecto |
| `pnpm mockup-diff --screen sell --case normal` | Compara una pantalla con la maqueta de computadora (con `pnpm dev` corriendo; necesita Playwright) |

Publicado en GitHub Pages, al lado de la maqueta: `main` en `app/` y cada rama en `ramas/<rama>/`.

## Licencia

**0BSD** (`LICENSE`): cualquiera puede usar, copiar, cambiar y vender Ferrebress, con o sin pago,
sin ninguna condición. El material de terceros que incluye mantiene su propia licencia: ver
`TERCEROS.md`.

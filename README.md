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
| `docs/analisis/muestras/` | Listas de precios inventadas, con la forma de las de tres proveedores, y análisis de sus formatos |
| `docs/adr/` | Decisiones técnicas vigentes (ADR) |
| `docs/ux/` | Mapa de pantallas, lineamientos visuales y referencias de UI/UX |
| `docs/plan/` | Plan de construcción: tareas, orden y dependencias |
| `proceso-sdd/` | Registro genérico del proceso de desarrollo (experimento SDD) |

## Etapas

1. **Análisis**: requerimientos → casos de uso.
2. **UI/UX** (terminada): mapa de pantallas y lineamientos visuales (`docs/ux/`).
3. **Diseño arquitectónico de UI** (terminada): tecnologías y organización de la biblioteca de componentes, sin backend.
4. **Planificación** (terminada): tareas de la construcción, su orden y sus dependencias (`docs/plan/`).
5. **Construcción del frontend** (terminada): componentes y pantallas con datos de prueba, aprobados y
   cuidados por las pruebas visuales (ADR-0016). La aplicación es la fuente de verdad visual (la vista de
   computadora).
6. **Arquitectura general** (terminada): lo que falta del frontend, el backend y todo aspecto técnico, con los
   requisitos no funcionales completos; cada decisión, un ADR aprobado por el responsable.
7. **Planificación** (`docs/plan/construccion.md`, a aprobar) y **construcción**.

## Ambientes

- `main`: ambiente de pruebas, el único (RNF-18).
- Cada tarea se trabaja en un branch descriptivo con commits chicos y llega a `main` por un PR
  que se abre al terminar la tarea (Constitución, art. 8).

## Frontend

Necesita Node 22 y pnpm 10 (`corepack enable`); para importar listas, también Python 3.10 o más nuevo con pip.

| Comando | Qué hace |
|---|---|
| `pnpm install` | Instala las dependencias |
| `pnpm python` | Instala en `.python/` las librerías que comprueban las planillas (ADR-0067 §5). Hace falta para importar listas con `pnpm dev:full` y para sus pruebas |
| `pnpm dev` | Levanta la aplicación en `http://localhost:5173`, con los datos de prueba |
| `pnpm build:mocks` | Arma la aplicación con los datos de prueba, sin servidor (GitHub Pages y pruebas visuales) |
| `pnpm check` | Corre lo mismo que la revisión automática de cada PR: lint, tipos, formato, build y peso |
| `pnpm format` | Deja el código con el formato del proyecto |
| `pnpm test:visual` | Pruebas visuales: compara cada pantalla con su captura aprobada (`tests/visual/`) |
| `pnpm test:visual:update` | Regenera las capturas que cambiaron (solo para un cambio de diseño aprobado) |

**Aprobar un cambio de diseño:** si el PR cambia a propósito cómo se ve una pantalla, las pruebas visuales
fallan y el informe del PR muestra la diferencia. Una vez aprobado, en Actions → «Frontend · pruebas
visuales» → «Run workflow» se elige la rama del PR: regenera las capturas en la misma imagen que usa la
revisión y las sube a la rama.

Publicado en GitHub Pages: `main` en la raíz (https://carlos-illobre.github.io/ferreteria/) y cada rama en
`ramas/<rama>/`. La dirección vieja `app/` lleva a la raíz.

## Licencia

**0BSD** (`LICENSE`): cualquiera puede usar, copiar, cambiar y vender Ferrebress, con o sin pago,
sin ninguna condición. El material de terceros que incluye mantiene su propia licencia: ver
`TERCEROS.md`.

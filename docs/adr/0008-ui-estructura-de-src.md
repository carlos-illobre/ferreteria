# ADR-0008 — Estructura de `src/` y regla de dependencias

- **Estado:** Aceptado (diseño arquitectónico de UI)
- **Fecha:** 2026-12-13
- **Requerimientos relacionados:** casos de uso CU-01 a CU-17

## Contexto
Todo el código va dentro de `src/`, separado de la documentación y del despliegue. Lo reutilizable en
otros proyectos tiene que quedar aislado de Ferrebress, y cada caso de uso tiene que poder trabajarse
leyendo una sola carpeta.

## Decisión
```
src/
  lib/          reutilizable en otros proyectos: no conoce Ferrebress
    ui/         componentes visuales y su CSS
    theme/      tokens, paletas, modo oscuro, fuentes
    format/     montos, fechas y números (es-AR)
  app/          marco de Ferrebress: rutas, menú, sesión, preferencias
  features/     una carpeta por caso de uso (sell/, orders/, cash/…)
    <feature>/
      <Name>Screen.tsx   pantalla (una por ruta)
      components/        piezas propias de la funcionalidad
      api.ts             funciones async (getX, saveX); hoy leen mocks/
      types.ts           tipos de la funcionalidad
      <rule>.ts          reglas provisorias (pricing.ts…), fuera de los componentes
      mocks/             datos de prueba; se borra cuando exista el backend
```
- **Dependencias (las verifica ESLint):** `lib` no importa de `app` ni de `features`; `app` importa de
  `lib` y de `features` (para las rutas); una funcionalidad importa de `lib` y nunca de otra
  funcionalidad. Lo que dos funcionalidades comparten sube a `lib` (si es genérico) o a `app`.
- **Reglas del negocio** (precio, redondeo, recargos, caja): provisorias, en archivos propios de su
  funcionalidad, nunca dentro de un componente. Se mudan al backend cuando exista.
- **Mocks:** solo los lee `api.ts` de su funcionalidad. Las funciones devuelven `Promise`, así los
  estados de carga y error se diseñan ahora.

## Alternativas consideradas
| Alternativa | Pros | Contras |
|---|---|---|
| Por capa técnica (components/, hooks/, services/) | Conocida | Un cambio de un caso de uso toca 4 carpetas: más lecturas y tokens |
| Monorepo con paquetes (pnpm workspaces) | Separación física de `lib` | Configuración extra sin un segundo proyecto que la use (YAGNI) |

## Consecuencias
- Un agente que trabaja en un caso de uso lee su carpeta y, como mucho, `lib/ui`.
- Separar `lib/` a un paquete propio es mover una carpeta: no depende de nada de Ferrebress.

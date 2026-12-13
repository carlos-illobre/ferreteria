# ADR-0008 — Estructura de `src/` y regla de dependencias

- **Estado:** Aceptado (diseño arquitectónico de UI)
- **Fecha:** 2026-12-13
- **Requerimientos relacionados:** casos de uso CU-01 a CU-17

## Contexto
Todo el código va dentro de `src/`, separado de la documentación y del despliegue. `src/` va a tener
el frontend y, más adelante, el backend: la división tiene que existir desde hoy para que, cuando
llegue el backend, no haya que mover archivos. Lo reutilizable en otros proyectos tiene que quedar
aislado de Ferrebress, y cada caso de uso tiene que poder trabajarse leyendo pocas carpetas.

## Decisión
```
src/
  frontend/       todo lo que corre en el navegador (raíz de Vite)
    lib/          reutilizable en otros proyectos: no conoce Ferrebress
      ui/         componentes visuales y su CSS
      theme/      tokens, paletas, modo oscuro, fuentes
      format/     montos, fechas y números (es-AR)
    app/          marco de Ferrebress: rutas, menú, sesión, preferencias
    features/     una carpeta por caso de uso (sell/, orders/, cash/…)
      <feature>/
        <Name>Screen.tsx   pantalla (una por ruta)
        components/        piezas propias de la funcionalidad
        api.ts             funciones async (getX, saveX); hoy leen mocks/, mañana llaman al backend
        mocks/             datos de prueba; se borra cuando exista el backend
  shared/         TypeScript puro que usan los dos lados: sin Preact, sin DOM, sin Node
    <feature>/
      types.ts           los datos que viajan entre frontend y backend (el contrato)
      <rule>.ts          reglas del negocio (pricing.ts…), fuera de los componentes
  backend/        hoy vacío; cuando exista, una carpeta por caso de uso, con los mismos nombres
```
- **Por qué `shared/`:** los tipos y las reglas que hoy usa el frontend son los que mañana va a usar
  el backend. Si nacen en `shared/`, el backend los importa sin mover nada; el frontend los sigue
  usando para mostrar cálculos al instante (el total mientras se arma la venta).
- **Dependencias (las verifica ESLint):** `shared` no importa de `frontend` ni de `backend`, ni
  Preact; `frontend` no importa de `backend` (y `backend`, cuando exista, no importa de `frontend`).
  Dentro de `frontend`: `lib` no importa de `app` ni de `features` (ni de `shared`: no conoce
  Ferrebress); `app` importa de `lib`, `features` y `shared`; una funcionalidad importa de `lib` y
  `shared`, y nunca de otra funcionalidad. Lo que dos funcionalidades comparten sube a `lib` (si es
  genérico) o a `app`.
- **Reglas del negocio** (precio, redondeo, recargos, caja): en `shared/<feature>/`, nunca dentro de
  un componente. Cuando exista el backend, él es quien las aplica de verdad.
- **Mocks:** solo los lee `api.ts` de su funcionalidad. Las funciones devuelven `Promise`, así los
  estados de carga y error se diseñan ahora, y pasar al backend es cambiar el cuerpo de `api.ts`.
- **Configuración:** hoy hay un solo `tsconfig.json` y Vite toma `src/frontend` como raíz. El backend
  sumará su propia configuración (por ejemplo `src/backend/tsconfig.json`) sin tocar estas carpetas.

## Alternativas consideradas
| Alternativa | Pros | Contras |
|---|---|---|
| Por capa técnica (components/, hooks/, services/) | Conocida | Un cambio de un caso de uso toca 4 carpetas: más lecturas y tokens |
| Monorepo con paquetes (pnpm workspaces) | Separación física de `lib`, frontend y backend | Configuración extra antes de que exista el backend (YAGNI); las carpetas de hoy se pueden convertir en paquetes sin moverlas |
| Tipos y reglas dentro de cada funcionalidad del frontend | Todo en una carpeta | Al llegar el backend habría que mudarlos a un lugar común |

## Consecuencias
- Un agente que trabaja en un caso de uso lee `frontend/features/<feature>`, `shared/<feature>` y, como
  mucho, `frontend/lib/ui`.
- Sumar el backend es crear `src/backend/`: ningún archivo existente cambia de lugar.
- Separar `frontend/lib/` a un paquete propio es mover una carpeta: no depende de nada de Ferrebress.

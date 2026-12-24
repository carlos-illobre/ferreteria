# ADR-0008 — Estructura de `src/` y regla de dependencias

- **Estado:** Aceptado (diseño de UI)
- **Fecha:** 2026-12-13
- **Requerimientos relacionados:** CU-01 a CU-17; Constitución art. 12; [ADR-0047](0047-roles-y-permisos.md)

## Contexto
Todo el código va en `src/`, separado de la documentación y del despliegue. `src/` tiene frontend y
backend; lo reutilizable en otros proyectos queda aislado de Ferrebress, y cada caso de uso se trabaja
leyendo pocas carpetas.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **Por caso de uso, con `shared/` para los dos lados** | Un caso de uso se lee en pocas carpetas | — |
| Por capa técnica (components/, hooks/, services/) | Conocida | Un cambio de un caso de uso toca 4 carpetas: más lecturas y tokens |
| Monorepo con paquetes (pnpm workspaces) | Separación física de `lib`, frontend y backend | Configuración extra (YAGNI); las carpetas se pueden convertir en paquetes sin moverlas |
| Tipos y reglas dentro de cada funcionalidad del frontend | Todo en una carpeta | El backend no podría usarlos sin mudarlos |

## Decisión
```
src/
  frontend/       todo lo que corre en el navegador (raíz de Vite)
    lib/          sin negocio: pedidos al servidor, eventos, imágenes, rutas, privacidad
    app/          marco de Ferrebress: rutas, menú, sesión, preferencias
    domain/       piezas del negocio compartidas (ADR-0012)
    features/     una carpeta por caso de uso (sell/, orders/, cash/…)
      <feature>/
        <Name>Screen.tsx   pantalla (una por ruta)
        components/        piezas propias de la funcionalidad
        api.ts             funciones async (getX, saveX) que llaman al backend
        mocks/             el mismo api.ts con datos de prueba, para las pruebas visuales y las vistas previas
  shared/         TypeScript puro que usan los dos lados: sin Preact, sin DOM, sin Node
    <feature>/
      types.ts           los datos que viajan entre frontend y backend (el contrato)
      <rule>.ts          reglas del negocio que usan los dos lados (ADR-0019)
  backend/        una carpeta por caso de uso, con los mismos nombres (ADR-0020)
  modules/        reutilizable en otros proyectos: no conoce Ferrebress
    ui-kit/client/   piezas de pantalla y su CSS, tokens, paletas, fuentes, marco (ADR-0055)
    es-ar/shared/    textos de montos, números y días (ADR-0055)
    <module>/        permisos, auditoría, ingreso… (ADR-0047 y siguientes)
```
- **Dependencias (las verifica ESLint):** `shared` no importa de `frontend`, de `backend` ni de Preact;
  `frontend` y `backend` no se importan entre sí. Dentro de `frontend`: `lib` no importa de `app`,
  `features`, `domain` ni `shared`; `app` importa de `lib`, `domain`, `features` y `shared`; una
  funcionalidad importa de `lib`, `domain` y `shared`, nunca de otra funcionalidad. Lo que dos
  funcionalidades comparten sube al kit (si es genérico) o a `domain` (si conoce el negocio).
- **Módulos reutilizables** (`src/modules/<módulo>/`, alias `@modules`, [ADR-0047](0047-roles-y-permisos.md) §7): debajo de todas las
  capas y sin saber nada de Ferrebress. `shared` importa solo su `shared/`; `frontend`, también su `client/`; `backend`,
  su `shared/` y su `server/`; el módulo no importa nada de la aplicación ni de otro módulo, salvo de un módulo hoja que
  declara (ADR-0055 §1).
- **Reglas del negocio:** nunca dentro de un componente. Las que usan los dos lados, en
  `shared/<feature>/`; el reparto entre `shared` y `backend` está en ADR-0019. El backend las aplica de
  verdad.
- **Mocks:** solo los lee `api.ts` de su funcionalidad. Las funciones devuelven `Promise`: los estados de
  carga y error ya existen, y conectar el backend es cambiar el cuerpo de `api.ts`.

## Justificación
- **Agentes:** un caso de uso se trabaja en `frontend/features/<feature>`, `shared/<feature>`,
  `backend/<feature>` y, como mucho, las piezas de `modules/ui-kit`.
- **Reutilización:** otro proyecto copia la carpeta de un módulo y lee solo su README.

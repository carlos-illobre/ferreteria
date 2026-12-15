# ADR-0006 — UI con Preact, Signals y TypeScript

- **Estado:** Aceptado (diseño arquitectónico de UI)
- **Fecha:** 2026-12-13
- **Requerimientos relacionados:** RNF de rendimiento y batería; ADR-0002

## Contexto
La etapa de construcción del frontend tiene que reproducir la maqueta de computadora al 100 % con
componentes reutilizables en otros proyectos, livianos en memoria y rápidos. El código lo escriben y
leen agentes de IA. Para el MVP el único navegador es **Chrome** (Android y computadora).

## Decisión
- **Preact 11** con **@preact/signals**: los signals actualizan solo el nodo que cambia, sin volver a
  dibujar el componente. Estado local a cada funcionalidad; sin biblioteca de estado global.
- **TypeScript 6.0** en modo estricto (typescript-eslint todavía no soporta la 7).
- **Vite 8** con `@preact/preset-vite`; **preact-iso** para rutas con carga diferida por pantalla.
- **lucide-preact** con importación por ícono (solo se empaqueta lo usado).
- **pnpm** como gestor de paquetes. Un solo paquete (sin workspaces): lo reutilizable vive en
  `src/frontend/lib/` (ADR-0008) y se separa a un paquete propio recién cuando otro proyecto lo use.
- Objetivo de **Chrome actual**: se usan `:has()`, `@layer`, *container queries* y View Transitions
  sin parches.
- Presupuesto: primera carga (marco + pantalla de entrada) **< 100 KB gzip** de JS (era 60 KB;
  el dueño lo subió el 2026-12-15 para dar margen a las piezas compartidas).

## Alternativas consideradas
| Alternativa | Pros | Contras |
|---|---|---|
| SolidJS | La más rápida | Se escribe como React pero funciona distinto: los agentes rompen la reactividad sin error |
| Svelte 5 | Muy liviana | Compilador y sintaxis propios; menos reutilizable fuera de Svelte |
| Lit (web components) | Reutilizable con cualquier framework | El shadow DOM complica igualar la maqueta al píxel y los temas |
| React 19 | El ecosistema más grande | ~45 KB; Preact da lo mismo con un décimo del peso |

## Consecuencias
- Los agentes escriben casi React, lo que conocen mejor: menos errores y menos tokens explicando.
- Si una biblioteca de React hiciera falta, `preact/compat` la cubre (no se usa hasta necesitarla).

# ADR-0006 — Stack del frontend: Preact, Signals, TypeScript y Vite

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-04, RNF-11, RNF-12, RNF-14

## Contexto
Los componentes tienen que ser livianos, rápidos y reutilizables en otros proyectos; el código lo
escriben y leen agentes de IA. Único navegador: Chrome (Android y computadora, RNF-04). Hay 20 pantallas
aprobadas y 269 capturas (ADR-0016). Supuestos (RNF-20): `time.search` < 0,1 s, `time.screenOpen` < 1 s,
`time.appStart` < 1,5 s, `js.firstLoad` < 100 KB gzip.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **Preact + Signals + TS + Vite** | Primera carga dentro de los 100 KB; los signals actualizan solo lo que cambia (poca CPU y batería); casi React, lo que mejor escriben los agentes | Ecosistema menor que React (lo cubre `preact/compat` si hiciera falta) |
| SolidJS | La más rápida | Se escribe como React pero funciona distinto: los agentes rompen la reactividad sin error |
| Svelte 5 | Muy liviana | Compilador y sintaxis propios; menos reutilizable; rehacer 20 pantallas y 269 capturas |
| Lit (web components) | Reutilizable con cualquier framework | El shadow DOM complica igualar el diseño al píxel y los temas |
| React 19 | Ecosistema más grande | Unos 45 KB más por lo mismo |
| HTML del servidor con poco JS (htmx) | Casi nada de JS en el cliente | Cada letra de la búsqueda y cada cálculo de precio sería un viaje al servidor: no cumple `time.search` ni el total al instante |

## Decisión
- **Preact 11** con **@preact/signals**: el signal actualiza solo el nodo que cambia. Estado local a cada
  funcionalidad; sin biblioteca de estado global.
- **TypeScript 6.0** estricto (typescript-eslint todavía no soporta la 7).
- **Vite 8** con `@preact/preset-vite`; **preact-iso** para rutas con carga diferida por pantalla.
- **pnpm**, un solo paquete (sin workspaces): lo reutilizable vive en `src/frontend/lib/` (ADR-0008) y se
  separa a un paquete propio cuando otro proyecto lo use.
- Objetivo: **Chrome actual**; `:has()`, `@layer` y *container queries* sin parches.
- Presupuesto: primera carga (marco + pantalla de entrada) **< 100 KB gzip** de JS (RNF-12), verificado
  por `pnpm size`. Las ventanas que se abren con un toque y pesan (la cámara, el reporte) vienen aparte
  (`domain/WindowsApart`): se bajan apenas se ve la primera pantalla y el *service worker* las guarda (ADR-0036).
- El backend (ADR-0019) no impone nada al frontend.

## Justificación
- **Batería y velocidad:** calcula en el cliente y responde al instante; los signals evitan redibujos.
- **Agentes:** casi React; convenciones escritas y verificadas por ESLint y las pruebas visuales.
- **KISS y costo:** cambiar no da una ganancia medible y obliga a rehacer y volver a aprobar todo (RNF-02).

## Lo que se pierde
- Ecosistema menor que React.

## Se revisa si
`js.firstLoad` o `time.appStart` superan su umbral y la causa es el framework (no el código de las
pantallas).

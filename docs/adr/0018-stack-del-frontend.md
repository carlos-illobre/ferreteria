# ADR-0018 — Se mantiene el stack del frontend

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-11, RNF-12, RNF-14; ADR-0006 a ADR-0016

## Contexto
El responsable dejó abierto todo lo técnico, incluido el stack del frontend ya construido: Preact 11 +
Signals + TypeScript + Vite + preact-iso (ADR-0006), CSS Modules con tokens (ADR-0007), estructura de
`src/` (ADR-0008, ADR-0012) y pruebas visuales (ADR-0016). Hay 20 pantallas aprobadas y 269 capturas.

Supuestos que usa (RNF-20): `time.search` < 0,1 s, `time.screenOpen` < 1 s, `time.appStart` < 1,5 s,
`js.firstLoad` < 100 KB gzip.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **Mantener** Preact + Signals + TS + Vite | Primera carga dentro de los 100 KB; los signals actualizan solo lo que cambia (poca CPU, poca batería); casi React, lo que mejor escriben los agentes; 20 pantallas aprobadas | Ecosistema menor que React (se cubre con `preact/compat` si hiciera falta) |
| Svelte 5 o SolidJS | Algo más livianos y rápidos | Rehacer 20 pantallas y 269 capturas; Solid rompe la reactividad sin error si se escribe como React (ADR-0006); sin ganancia medible para 2 dispositivos |
| React 19 | Ecosistema más grande | Unos 45 KB más; mismo código que hoy con más peso |
| HTML del servidor con poco JS (htmx, plantillas) | Casi nada de JS en el cliente | Cada letra de la búsqueda y cada cambio del cálculo de precio sería un viaje al servidor: no cumple `time.search` ni el total al instante; rehacer todo |

## Decisión
Se mantienen ADR-0006 a ADR-0016 sin cambios. El backend (ADR-0019) no impone nada al frontend.

## Justificación
- **Rendimiento:** ya cumple el presupuesto de JS y responde al instante porque calcula en el cliente;
  los signals evitan redibujos (menos CPU y batería).
- **Agentes:** las convenciones ya están escritas y verificadas por ESLint y las pruebas visuales.
- **KISS y costo:** cambiar no da una ganancia medible y obliga a rehacer y volver a aprobar todo
  (RNF-02).

## Lo que se pierde
- Ninguna desventaja nueva. Se revisa si `js.firstLoad` o `time.appStart` superan su umbral y la causa
  es el framework (no el código de las pantallas).

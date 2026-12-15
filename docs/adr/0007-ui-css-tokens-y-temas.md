# ADR-0007 — CSS: tokens, capas y CSS Modules

- **Estado:** Aceptado (diseño arquitectónico de UI).
  Lo que dice de la maqueta como referencia vigente vale para la aplicación aprobada (ADR-0015).
- **Fecha:** 2026-12-13
- **Requerimientos relacionados:** lineamientos de UX (paletas, modo oscuro, animaciones)

## Contexto
La maqueta ya define su diseño con variables CSS (colores, espacios, radios, sombras, 4 paletas y modo
oscuro). Hay que portarla sin perder fidelidad, sin repeticiones y sin costo en tiempo de ejecución.

## Decisión
- **Tokens:** las variables CSS de la maqueta son la única fuente de colores, espacios, radios,
  sombras, letras y duraciones. Ningún componente escribe un color o una medida fija.
- **Temas:** paleta y modo se eligen con atributos en `<html>` (`data-palette`, `data-theme`); cambiar de
  tema no vuelve a dibujar componentes. El fundido usa View Transitions.
- **Capas:** `@layer reset, tokens, base, components, utilities` fija el orden de prioridad: nada de
  peleas de especificidad ni `!important`.
- **CSS Modules** por componente (`Button.module.css` al lado de `Button.tsx`): clases aisladas, sin
  choques de nombres, y el CSS de una pantalla se carga con su pantalla.
- **Fuentes:** los mismos woff2 de la maqueta (Kanit, Manrope), locales y precargados.
- **Movimiento:** solo `transform` y `opacity`, apagado con `prefers-reduced-motion` y con la
  preferencia de Configuración.

## Alternativas consideradas
| Alternativa | Pros | Contras |
|---|---|---|
| CSS-in-JS en tiempo de ejecución | Estilos junto al componente | Cuesta memoria y CPU en cada dibujo |
| Tailwind | Rápido para prototipar | Igualar la maqueta al píxel con clases sueltas es difícil de mantener |
| vanilla-extract | Tipado y sin runtime | Otra herramienta más para lo mismo que dan tokens + CSS Modules |

## Consecuencias
- Cambiar una paleta o una medida se hace en un solo archivo de tokens.
- Los componentes de `src/frontend/lib/ui` quedan listos para otro proyecto con solo cambiar los tokens.

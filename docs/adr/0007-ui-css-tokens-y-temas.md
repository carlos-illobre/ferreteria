# ADR-0007 — CSS: tokens, capas y CSS Modules

- **Estado:** Aceptado (diseño de UI)
- **Fecha:** 2026-12-13
- **Requerimientos relacionados:** lineamientos de UX (paletas, modo oscuro)

## Contexto
El diseño aprobado usa variables CSS para colores, espacios, radios, sombras, 4 paletas y modo oscuro.
Hay que mantenerlo fiel, sin repeticiones y sin costo en tiempo de ejecución.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **Tokens + capas + CSS Modules** | Sin runtime; un solo lugar por valor | — |
| CSS-in-JS en tiempo de ejecución | Estilos junto al componente | Memoria y CPU en cada dibujo |
| Tailwind | Rápido para prototipar | Igualar el diseño al píxel con clases sueltas es difícil de mantener |
| vanilla-extract | Tipado y sin runtime | Otra herramienta para lo mismo que dan tokens + CSS Modules |

## Decisión
- **Tokens** (`src/modules/ui-kit/client/theme/`, ADR-0055): única fuente de colores, espacios, radios, sombras, letras y
  duraciones. Ningún componente escribe un color o una medida fija.
- **Temas:** paleta y modo con atributos en `<html>` (`data-palette`, `data-theme`); cambiar de tema no
  vuelve a dibujar componentes. El fundido usa View Transitions.
- **Capas:** `@layer reset, tokens, base, components, utilities`: sin peleas de especificidad ni
  `!important`.
- **CSS Modules** por componente (`Button.module.css` al lado de `Button.tsx`): clases aisladas; el CSS de
  una pantalla se carga con ella.
- **Fuentes:** Kanit y Manrope en woff2, locales y precargadas.
- Movimiento: ADR-0014.

## Justificación
- **Velocidad y CPU:** nada se calcula en tiempo de ejecución.
- **Agentes:** cambiar una paleta o una medida es tocar un archivo de tokens; las piezas del
  kit (`src/modules/ui-kit/`) sirven en otro proyecto cambiando solo los tokens.

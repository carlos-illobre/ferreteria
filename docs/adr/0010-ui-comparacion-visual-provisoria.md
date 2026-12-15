# ADR-0010 — Comparación visual provisoria contra la maqueta

- **Estado:** Reemplazado por ADR-0015 (2026-12-15): el responsable aprobó los componentes y se
  borraron la maqueta, `tools/mockup-diff/` y `?case=`, como preveía este ADR.
- **Fecha:** 2026-12-13
- **Requerimientos relacionados:** Constitución 2.1.2

## Contexto
En proyectos anteriores el código no respetó la maqueta y hubo que rehacerlo. Hace falta una prueba
objetiva de que cada pantalla construida es idéntica a la maqueta de computadora. Es provisoria: la
maqueta y esta prueba desaparecen cuando los componentes estén aprobados; recién ahí se escriben las
pruebas unitarias.

## Decisión
- Un script de Playwright en `tools/mockup-diff/` (fuera de `src/`) abre una pantalla de la aplicación
  y la misma pantalla de la maqueta en el **mismo caso y estado**, en claro y oscuro, a 1366 × 768, y
  las compara **píxel por píxel**.
- La maqueta no se modifica: al capturarla, el script oculta el panel «Estados» y el selector
  Computadora/Celular con una hoja de estilo inyectada.
- Para reproducir cada caso, la aplicación en modo desarrollo acepta `?case=<id>`, que elige qué mock
  devuelve `api.ts`. No existe en el build de producción.
- **Tolerancia:** 0 píxeles distintos fuera de una diferencia de color ≤ 2 por canal (suavizado de
  letras). Lo que supere eso se corrige o se explica en el PR.
- Cada PR compara **solo las pantallas que toca**; se corre a mano y su resultado va en el PR.

## Alternativas consideradas
| Alternativa | Pros | Contras |
|---|---|---|
| Revisión a ojo | Sin herramientas | Es lo que falló antes: las diferencias chicas se acumulan |
| Pruebas visuales permanentes en CI | Protegen siempre | Mantenerlas cuesta y la referencia (la maqueta) va a desaparecer |

## Consecuencias
- «Idéntico a la maqueta» pasa a ser un número verificable en cada PR.
- Al aprobar los componentes se borran `tools/mockup-diff/`, `?case=` y la maqueta.

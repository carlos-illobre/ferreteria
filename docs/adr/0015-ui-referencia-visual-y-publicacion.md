# ADR-0015 — Referencia visual: la aplicación aprobada, publicada por rama

- **Estado:** Aceptado (construcción)
- **Fecha:** 2026-12-15
- **Requerimientos relacionados:** RNF-02; Constitución 2.1.2 y 2.1.3

## Contexto
El responsable aprueba el diseño navegando la aplicación publicada, no leyendo código. Una segunda
versión de cada pantalla (maqueta) obligaría a hacer cada cambio dos veces.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **La aplicación aprobada como referencia, publicada por rama** | Un solo lugar por pantalla; se navega como la aplicación real | — |
| Mantener una maqueta como referencia | Diseño original a mano | Cada cambio se hace dos veces o la maqueta queda vieja y confunde |
| Revisar con capturas en el PR | No hay que publicar | No se puede navegar ni probar como la aplicación real |

## Decisión
- La **aplicación aprobada** es la referencia visual; la vista de computadora es la fuente de verdad
  (Constitución 2.1.3). Un cambio visual que se aparte de lo aprobado se muestra antes al responsable.
- No hay maqueta, comparador ni parámetros de prueba en la aplicación (como `?case=`).
- **Publicación:** cada push publica el frontend navegable, con sus datos inventados, en GitHub Pages:
  `main` en la raíz y cada rama en `ramas/<rama>/`; `app/` lleva a la raíz. Al recargar una pantalla
  interna se vuelve a la misma pantalla. Cada PR de construcción trae el link a su versión publicada.
  Lo publicado es también la **demo pública** (RF-US-14): el build lleva `VITE_PUBLIC_DEMO=1`
  (`frontend-pages.yml`), que agrega la banda de la demo; `pnpm dev` y las pruebas no lo llevan.

## Justificación
- **Agentes y KISS:** cada pantalla existe una sola vez; nada de código de prueba en la aplicación.

## Lo que se pierde
- El diseño original queda solo en la historia de git.

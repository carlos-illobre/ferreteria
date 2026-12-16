# ADR-0016 — Pruebas visuales: capturas de la aplicación aprobada

- **Estado:** Aceptado (construcción)
- **Fecha:** 2026-12-15
- **Requerimientos relacionados:** Constitución 2.1.2 y 2.1.3; ADR-0011, ADR-0015

## Contexto
La aplicación aprobada es la referencia visual (ADR-0015) y hace falta que algo avise si un cambio la
mueve. El responsable pidió solo las pruebas necesarias para que las pantallas no pierdan el diseño
aprobado.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **Playwright Test con capturas en el repositorio** | Sin servicios externos; corre en cada PR | Las capturas ocupan lugar en el repositorio |
| Servicio externo de capturas (Chromatic, Percy) | Revisión cómoda de diferencias | Costo, cuenta externa y datos fuera del repositorio |
| Comparar a mano antes de cada PR | Sin herramientas nuevas | Depende de que alguien se acuerde; no cubre todos los estados |
| Parámetro `?case=` para mostrar estados | Cubre estados que vienen del servidor | Mete código de prueba en la aplicación (ADR-0015) |

## Decisión
- **Playwright Test** (`@playwright/test`, Apache-2.0) guarda capturas de la aplicación aprobada en
  `tests/visual/__screenshots__/` y compara cada cambio contra ellas; si algo se mueve, la prueba falla y
  el informe muestra la diferencia.
- Se prueba la **versión de producción** (`pnpm build`), en computadora (1366 × 768) y celular
  (390 × 844), con la hora fija y las animaciones apagadas con el interruptor «Animaciones» de la
  aplicación. El navegador dibuja las letras siempre igual (sin ajuste de contorno ni subpíxeles). Solo
  se tapa lo que cambia solo (la cuenta regresiva del QR del ingreso) o lo que cada máquina dibuja con su
  propia letra (la tecla «⌫» del teclado de Inventario).
- **Qué se captura, por pantalla, y nada más:**
  1. la pantalla como abre, en computadora y celular, en claro y oscuro;
  2. cada otra vista (lista y tablero, pestañas, pasos) y cada ventana, hoja o menú que se abre, en claro;
  3. los estados que se alcanzan usando la pantalla y tienen diseño propio (búsqueda sin resultados, un
     aviso de validación, un cliente bloqueado, la caja cerrada…).
  Los estados se alcanzan usando la pantalla, sin parámetros ni trucos en el código.
- Corren en GitHub en cada PR que toque el código (`Frontend · pruebas visuales`), con la imagen oficial
  de Playwright. No forman parte de `pnpm check` (tardan unos 3 minutos); localmente se corre solo la
  pantalla tocada (`pnpm test:visual -g <pantalla>`).
- **Un cambio de diseño aprobado** actualiza las capturas con `pnpm test:visual:update` o con el workflow
  manual que las regenera y las sube a la rama; las capturas nuevas se revisan en el PR.
- Los estados que solo puede mandar el servidor (por ejemplo, una lista vacía de entrada) se suman con el
  backend, simulando sus respuestas en la prueba.

## Justificación
- **Agentes:** un cambio que mueve el diseño falla solo, sin depender de una revisión a ojo.
- **KISS y costo:** sin servicios externos; nada de código de prueba en la aplicación.

## Lo que se pierde
- Las capturas ocupan lugar: 269 capturas, unos 44 MB, y cada cambio de diseño aprobado suma las nuevas a
  la historia de git.

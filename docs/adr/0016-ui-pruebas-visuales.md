# ADR-0016 — Pruebas visuales: capturas de la aplicación aprobada

- **Estado:** Propuesto (construcción)
- **Fecha:** 2026-12-15
- **Requerimientos relacionados:** Constitución 2.1.2 y 2.1.3; ADR-0011, ADR-0015

## Contexto
Desde ADR-0015 la aplicación aprobada es la referencia visual, pero nada avisa si un cambio la mueve:
el comparador contra la maqueta ya no existe y revisar capturas a mano depende de que alguien se
acuerde. El responsable pidió solo las pruebas necesarias para que las pantallas no pierdan el
diseño aprobado.

## Decisión
- **Playwright Test** (`@playwright/test`, Apache-2.0) guarda capturas de la aplicación aprobada en
  `tests/visual/__screenshots__/` y cada cambio se compara contra ellas. Si algo se mueve, la prueba
  falla y el informe muestra la diferencia.
- Se prueba la **versión de producción** (`pnpm build`), en computadora (1366 × 768) y celular
  (390 × 844), con la hora fija y las animaciones apagadas con el mismo interruptor «Animaciones»
  de la aplicación (así nada queda capturado a mitad de camino). El navegador dibuja las letras
  siempre igual (sin ajuste de contorno ni subpíxeles), para que las capturas coincidan en cualquier
  máquina. Lo único que se tapa es lo que cambia solo (la cuenta regresiva del QR del ingreso) o
  lo que cada máquina dibuja con su propia letra (la tecla «⌫» del teclado de Inventario).
- **Qué se captura, por pantalla, y nada más:**
  1. la pantalla como abre, en computadora y celular, en modo claro y oscuro;
  2. cada otra vista (lista y tablero, pestañas, pasos) y cada ventana, hoja o menú que se abre, en
     modo claro;
  3. los estados que se alcanzan usando la pantalla y tienen su propio diseño (búsqueda sin
     resultados, un aviso de validación, un cliente bloqueado, la caja cerrada…).
  Los estados se alcanzan usando la pantalla, sin parámetros ni trucos en el código.
- Corren en GitHub en cada PR que toque el código (`Frontend · pruebas visuales`), con la imagen
  oficial de Playwright para que todas las capturas se dibujen igual. No forman parte de
  `pnpm check` porque tardan más.
- **Un cambio de diseño aprobado** actualiza las capturas con `pnpm test:visual:update` o con el
  workflow manual que las regenera y las sube a la rama. Las capturas nuevas se revisan en el PR,
  como cualquier otro cambio.

## Alternativas consideradas
| Alternativa | Pros | Contras |
|---|---|---|
| Servicio externo de capturas (Chromatic, Percy) | Revisión cómoda de diferencias | Costo, cuenta externa y datos fuera del repositorio |
| Comparar a mano antes de cada PR | Sin herramientas nuevas | Depende de que alguien se acuerde; no cubre todos los estados |
| Volver a `?case=` para mostrar estados | Cubre estados que vienen del servidor | Vuelve a meter código de prueba en la aplicación (ADR-0015) |

## Consecuencias
- Las capturas ocupan lugar en el repositorio: 269 capturas, unos 44 MB. Cada cambio de diseño
  aprobado suma las capturas nuevas a la historia de git.
- La corrida completa tarda unos 3 minutos: corre sola en cada PR y no forma parte de
  `pnpm check`. Localmente se corre solo la pantalla que se tocó (`pnpm test:visual -g <pantalla>`).
- Los estados que solo puede mandar el servidor (por ejemplo, una lista vacía de entrada) se suman
  cuando exista el backend, simulando sus respuestas en la prueba.

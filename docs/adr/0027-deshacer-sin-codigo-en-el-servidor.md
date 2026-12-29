# ADR-0027 — Deshacer sin código de reversa en el servidor

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-02, RNF-08; RF-GE-05; RF-VE-08, RF-VE-09, RF-IN-04, RF-IN-08, RF-CC-03,
  RF-CC-06, RF-CO-06

## Contexto
La aplicación aprobada ofrece «Deshacer» durante 5 segundos en unas 20 acciones (RNF-08). No es
obligatorio en el MVP: se puede quitar si es caro. Hay dos tipos de acción con Deshacer:
- **cambios de un valor** (estado de un pedido, bloquear un cliente, foto, ubicación, estado de un
  reporte): `saveWithUndo` (del kit) deshace guardando el valor anterior;
- **operaciones que crean registros y mueven stock o plata** (cobrar, anular, guardar un conteo, dar de
  baja, cobrar una cuenta).

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| Quitar Deshacer | Nada que construir | Cambiar unas 20 piezas aprobadas y sus capturas (RNF-02); un toque equivocado al cobrar se corrige anulando (y deja una anomalía) |
| Guardar al instante y una **reversa en el servidor** por operación | Nada pendiente en el dispositivo | Una reversa por operación (stock, anomalías, deuda): mucho código y casos borde |
| **Cambios de valor: guardar el anterior. Operaciones: envío diferido 5 s en el cliente** | Cero código nuevo en el servidor; una función nueva en el cliente | Si el dispositivo se apaga en esos 5 s, la operación se pierde |

## Decisión
1. Deshacer **se mantiene** en todas las pantallas aprobadas.
2. **Cambios de un valor:** Deshacer manda otra vez el valor anterior; para el servidor es un guardado
   común.
3. **Operaciones que crean registros:** el cliente muestra el resultado al instante, retiene el pedido
   **5 segundos** (lo que dura el aviso) y recién entonces lo manda; Deshacer lo descarta sin mandarlo.
   Si la pestaña se oculta o se cierra, lo pendiente se manda en ese momento (`fetch` con `keepalive`).
   Con «Salir», lo que espera y lo que está en camino **de todas las pestañas** termina antes de cerrar la sesión. Cada
   pestaña con algo sin guardar tiene un turno a su nombre (`navigator.locks`, `src/frontend/app/turns.ts`): a esas les
   pregunta la pestaña donde se tocó «Salir» (`src/frontend/app/signedOutElsewhere.ts`), con hasta 5 segundos por cada
   espera a la red. Lo que quedó sin guardar lo resuelve la persona en una ventana (`src/frontend/app/leaving.ts`), uno por
   uno: lo que había fallado no se reintenta solo. **No se guarda en el dispositivo:** quien se siente después en esa compu
   podría cambiarlo, y saldría a nombre de otra persona.
   Todo lo que se guarda pasa por un solo lugar que lo cuenta mientras dura
   (`src/modules/ui-kit/client/ui/Toast/countSaving.ts`): lo que espera su «Deshacer», lo que se manda en el momento y la
   comprobación de precios de una venta.
   Cada acción lleva de quién es desde que se hace (`X-Account`, una marca del correo); el servidor rechaza con 409
   `account_changed` la que llega con la sesión de otra cuenta (`src/backend/app/sameAccount.ts`), así que un reintento o un
   envío tardío nunca sale a nombre de quien entró después. Si entra otra cuenta en la misma página, o la cuenta se da de
   baja, lo pendiente se descarta.
   Una sola función en el cliente, al lado de `saveWithUndo`.
4. Si el envío diferido falla, aparece un aviso que no se cierra solo, con «Reintentar», aunque el
   usuario ya esté en otra tarea; lo pendiente queda en memoria mientras la aplicación esté abierta
   (RF-GE-05).

## Justificación
- **Velocidad:** la pantalla responde al instante (`time.save`); el pedido sale una sola vez.
- **Agentes y KISS:** ninguna reversa en el servidor; la regla entra en dos líneas de
  `src/CONVENTIONS.md` («cambio de valor → guardar el anterior; operación → envío diferido»).
- **RNF-02:** ninguna pantalla aprobada cambia.

## Lo que se pierde
- Lo que no se pudo guardar y la persona deja al «Salir igual» se pierde, y la ventana lo avisa antes.
- Un pedido que salió y del que no llegó respuesta puede haberse hecho: la ventana dice que no se sabe.
- Una operación hecha justo antes de que la laptop se apague de golpe (sin ocultar la pestaña) se pierde.
  Es raro y se ve al instante (la venta no figura en Ventas del día).
- Durante esos 5 s, otro dispositivo todavía no ve la operación.

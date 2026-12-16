# ADR-0027 — Deshacer se mantiene, sin código de reversa en el servidor

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-08; RF-VE-08, RF-VE-09, RF-IN-04, RF-IN-08, RF-CC-03, RF-CC-06, RF-CO-06

## Contexto
La aplicación aprobada ofrece «Deshacer» durante 5 segundos en unas 20 acciones (RNF-08). El
responsable lo sacó del alcance **obligatorio** del MVP: se puede quitar si es caro o difícil. Hay dos
tipos de acción con Deshacer:
- **cambios de un valor** (estado de un pedido, bloquear un cliente, foto, ubicación, estado de un
  reporte): hoy `lib/ui/Toast/saveWithUndo` deshace **guardando el valor anterior**;
- **operaciones que crean registros y mueven stock o plata** (cobrar, anular, guardar un conteo, dar de
  baja, cobrar una cuenta).

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| Quitar Deshacer | Nada que construir | Cambiar unas 20 piezas aprobadas y sus capturas (RNF-02); un toque equivocado al cobrar se corrige anulando (y deja una anomalía) |
| Guardar al instante y una **reversa en el servidor** por cada operación | Nada queda pendiente en el dispositivo | Una reversa por operación (stock, anomalías, deuda): mucho código y casos borde |
| **Cambios de valor: guardar el anterior. Operaciones: envío diferido 5 s en el cliente** | Cero código nuevo en el servidor; una sola función nueva en el cliente | Si el dispositivo se apaga en esos 5 s, la operación se pierde |

## Decisión
1. Deshacer **se mantiene** en todas las pantallas aprobadas.
2. **Cambios de un valor:** como hoy, Deshacer manda otra vez el valor anterior. El servidor no sabe que
   es un «deshacer»: es un guardado común.
3. **Operaciones que crean registros:** el cliente muestra el resultado al instante, retiene el pedido
   **5 segundos** (lo que dura el aviso) y recién entonces lo manda. Deshacer lo descarta sin haberlo
   mandado. Si la pestaña se oculta o se cierra, lo pendiente se manda en ese momento (`fetch` con
   `keepalive`). Una sola función en el cliente, al lado de `saveWithUndo`.
4. Si el envío diferido falla, se avisa y se ofrece reintentar (mismo estado de error que cualquier
   guardado).

## Justificación
- **Costo y KISS:** el servidor no tiene ninguna reversa; el cliente suma una función.
- **Agentes:** la regla entra en dos líneas de `src/CONVENTIONS.md` («cambio de valor → guardar el
  anterior; operación → envío diferido»).
- **Rendimiento:** la pantalla responde al instante (`time.save`); el pedido sale igual una sola vez.
- **RNF-02:** ninguna pantalla aprobada cambia.

## Lo que se pierde
- Una operación hecha justo antes de que la laptop se apague de golpe (sin ocultar la pestaña) se
  pierde. Es raro y se ve al instante (la venta no figura en Ventas del día).
- Durante esos 5 s, otro dispositivo todavía no ve la operación.
- Ninguna pantalla ni requisito cambia por esta decisión.

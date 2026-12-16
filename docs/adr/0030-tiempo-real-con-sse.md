# ADR-0030 — Tiempo real con SSE, solo con la pantalla visible

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Nota (2026-12-16):** Caddy pasa `/api/events` con `flush_interval -1` (ADR-0043).
- **Requerimientos relacionados:** RF-US-02, RF-US-06, RF-US-04, CU-06, CU-13; RNF-14

## Contexto
Hay cosas que el servidor tiene que avisar sin que nadie pregunte: el código que el celular escaneó para
la laptop (RF-US-06), la foto que el celular sacó para la Recepción de la laptop, la aprobación del QR
del ingreso (RF-US-02), «el catálogo cambió» (ADR-0029) y si hay un celular conectado (indicador de la
laptop). Supuestos (RNF-20): `devices.concurrent` = 2, `battery.proxies`.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **SSE** (`EventSource`) + pedidos comunes para mandar | HTTP común; el navegador reconecta solo; sin librería; un solo sentido alcanza | Solo servidor → cliente |
| WebSocket | Dos sentidos | Protocolo aparte, reconexión a mano, más código en los dos lados |
| Consultar cada N segundos | Lo más simple | Gasta datos y batería aunque no pase nada; demora |
| Notificaciones push | Llega con la app cerrada | Fuera del MVP; trabajo en segundo plano (RNF-14) |

## Decisión
1. Un canal `GET /api/events` por sesión, abierto **solo mientras la pantalla está visible**
   (`visibilitychange` lo cierra y lo abre). Un comentario cada 50 s lo mantiene vivo, solo con la pantalla visible: sin él, la red móvil o el
   proxy cortan la conexión inactiva (aprobado por el responsable).
2. Para mandar (escaneo, foto), el celular hace un `POST` común; el servidor lo reenvía a las laptops del
   **mismo usuario** con el canal abierto; la pantalla abierta decide si lo usa.
3. **Presencia:** «celular conectado» = el celular del usuario tiene el canal abierto.
4. El QR del ingreso usa un canal propio, sin sesión, ligado al código de un solo uso (ADR-0031).
5. Los mensajes viven en memoria del proceso. Durante los segundos del cambio de instancia de un
   despliegue (ADR-0021) un mensaje se puede perder: el usuario escanea otra vez.

## Justificación
- **Batería y datos:** nada abierto con la pantalla apagada; ningún pedido periódico.
- **KISS y agentes:** API nativa del navegador; un módulo en el backend (`app/events.ts`) y uno en el
  cliente.

## Lo que se pierde
- Un escaneo hecho justo durante un despliegue se pierde (se repite).
- **Se revisa si** `battery.proxies` muestra mucho tiempo con el canal abierto o si `devices.concurrent`
  > 10 (los mensajes en memoria no sirven con varios servidores).

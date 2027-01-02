# ADR-0030 — Tiempo real con SSE, solo con la pantalla visible

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RF-US-02, RF-US-04, RF-US-06, CU-06, CU-13; RNF-14; [ADR-0047](0047-roles-y-permisos.md)

## Contexto
El servidor tiene que avisar sin que nadie pregunte: el código que el celular escaneó para la laptop
(RF-US-06), la foto que el celular sacó para la Recepción de la laptop, la aprobación del QR del ingreso
(RF-US-02), «el catálogo cambió» (ADR-0029) y si hay un celular conectado (indicador de la laptop).
Supuestos (RNF-20): `devices.concurrent` = 2, `battery.proxies`.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **SSE** (`EventSource`) + pedidos comunes para mandar | HTTP común; el navegador reconecta solo; sin librería; un solo sentido alcanza | Solo servidor → cliente |
| WebSocket | Dos sentidos | Protocolo aparte, reconexión a mano, más código en los dos lados |
| Consultar cada N segundos | Lo más simple | Gasta datos y batería aunque no pase nada; demora |
| Notificaciones push | Llega con la app cerrada | Fuera del MVP; trabajo en segundo plano (RNF-14) |

## Decisión
1. Un canal `GET /api/events` por sesión, abierto **solo mientras la pantalla está visible**
   (`visibilitychange` lo cierra y lo abre). Un comentario cada 50 s, solo con la pantalla visible, lo
   mantiene vivo: sin él, la red móvil o el proxy cortan la conexión inactiva. Ningún proxy lo retiene ni
   lo comprime: la respuesta lo pide (ADR-0068 §1). El canal dura lo que dura su sesión: «Salir» cierra el de ese dispositivo y quitar un correo, todos
   los de ese usuario, al instante; antes de cada comentario el servidor vuelve a revisar la sesión, así que el
   bloqueo del celular a las 23:59 o una sesión vencida lo cierran en menos de 50 s. A una sesión cuya cuenta se
   quitó, el canal le manda `accountRemoved` y termina (ADR-0031 §5, RF-US-31).
   - **Si se corta por la red,** el navegador lo abre de nuevo solo. **Si el servidor contesta otra cosa** (el 502 del
     proxy durante un despliegue), el navegador lo cierra del todo y lo abre la aplicación (`reopening.ts`), solo con la
     pantalla visible: espera hasta 2 s y cada vez el doble, con tope de 1 minuto y la mitad al azar, para que los
     dispositivos no vuelvan juntos. Antes pregunta por la cuenta con un pedido chico, porque `EventSource` no dice por
     qué lo rechazaron: con un 401 prueba una vez más y no insiste. Al entrar de nuevo sobre la
     pantalla (RF-US-10) se abre otra vez.
   - **Al volver** pide lo que se pudo perder: el catálogo, los permisos, las copias de seguridad y los diagramas.
2. Para mandar (escaneo, foto), el celular hace un `POST` común; el servidor lo reenvía a las laptops del
   **mismo usuario** con el canal abierto; la pantalla abierta decide si lo usa. Toda foto va por
   `/api/receive/phonePhoto`, que Caddy ya acepta: dice de qué pedido y de qué es, no se guarda y viaja en el evento
   (un documento, unos 400 KB).
3. **Presencia:** «celular conectado» = el celular del usuario tiene el canal abierto. El servidor la manda a los
   canales del usuario cada vez que uno abre o cierra. Es un estado, no un aviso: el cliente guarda la última que
   le llegó mientras su canal sigue abierto y se la da a quien empieza a escuchar después (una pantalla que se abre
   más tarde); un canal nuevo empieza sin ninguna y espera la suya.
4. El QR del ingreso usa un canal propio, sin sesión, ligado al código de un solo uso (ADR-0031).
5. Los mensajes viven en memoria del proceso: uno enviado durante un despliegue se puede perder y el
   usuario escanea otra vez. Una foto (RF-GE-19) se repite sola: al abrirse un canal llega la presencia (§3), la
   laptop que la espera repite el mismo pedido y el celular manda la que sacó; si ninguna
   laptop conectada lo repite en 4 s, el celular da el pedido por terminado y cierra la cámara.
6. **Permisos:** cada evento declara el permiso que pide (el de una foto, según de qué es) y sale solo si el destinatario lo tiene al mandarlo;
   `permissionsChanged` avisa a quien le cambiaron los permisos ([ADR-0047](0047-roles-y-permisos.md) §4).

## Justificación
- **Batería y datos:** nada abierto con la pantalla apagada; ningún pedido periódico con el canal abierto.
- **Agentes y KISS:** API nativa del navegador; un módulo en el backend (`app/events.ts`) y uno en el
  cliente.

## Lo que se pierde
- Un escaneo hecho justo durante un despliegue se pierde (se repite).

## Se revisa si
`battery.proxies` muestra mucho tiempo con el canal abierto, o `devices.concurrent` > 10 (los mensajes en
memoria no sirven con varios servidores).

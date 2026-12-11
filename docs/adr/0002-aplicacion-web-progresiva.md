# ADR-0002 — Aplicación web progresiva (PWA) única para laptop y celular

- **Estado:** Propuesto
- **Fecha:** 2026-12-11
- **Preguntas relacionadas:** P-US-06, P-US-07, P-US-08

## Contexto
El sistema se usa desde una laptop en el mostrador y desde el celular del empleado (cámara para
fotos de remitos y códigos de barras, huella, micrófono). Se hostea en un VPS propio. Hay un solo
desarrollador/mantenedor y el presupuesto es acotado.

## Decisión
Construir **una sola aplicación web** responsive e instalable como **PWA**, servida desde el VPS,
que en el celular use las APIs del navegador: cámara (`getUserMedia`), lectura de códigos de barras,
reconocimiento de voz (Web Speech API, donde esté disponible), WebAuthn/passkeys (huella) y
almacenamiento local para un eventual modo sin conexión.

## Alternativas consideradas
| Alternativa | Pros | Contras |
|---|---|---|
| App nativa Android/iOS + web | Mejor acceso al hardware | Dos o tres bases de código; publicación en tiendas |
| App híbrida (Capacitor, React Native) | Un código, acceso nativo | Más complejidad de build y distribución |
| Solo web de escritorio | Lo más simple | Pierde cámara, huella y escáner del celular |

## Consecuencias
- Un solo código y un solo despliegue; actualizaciones instantáneas sin tiendas.
- Algunas APIs dependen del navegador (ej. reconocimiento de voz en iOS es limitado): cada función
  que use hardware debe tener una alternativa (teclado/búsqueda).
- Requiere HTTPS con dominio propio en el VPS (necesario para cámara, WebAuthn y PWA).

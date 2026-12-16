# ADR-0037 — Tareas del negocio sin temporizadores: en el primer pedido del día

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RF-RE-03, RF-CO-06, RF-LP-02, RF-LP-04; RNF-14, RNF-16; ADR-0024, ADR-0025, ADR-0026

## Contexto
Algunas reglas dependen del paso del tiempo: los **costos fijos recurrentes** se generan solos cada mes
(RF-RE-03) y un **pedido atrasado** (enviado, sin recibir, con la fecha esperada vencida) abre una
anomalía (RF-CO-06). Los temporizadores son el último recurso (RNF-28). Las demás tareas ya tienen su
evento: planillas pendientes al desplegar (ADR-0025), fotos viejas al arrancar y al subir (ADR-0026),
métricas al cambiar la hora (ADR-0024).

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **Al primer pedido de cada día** | Sin reloj; un solo lugar; si nadie usa el sistema, no hay nada que mostrar | El primer pedido del día tarda unos milisegundos más |
| Al abrir cada pantalla que las muestra | Sin reloj | La misma regla llamada desde varias pantallas (Costos fijos, Reportes, Anomalías, Inicio) |
| Calcular sin guardar (consultas) | Nada que generar | Las anomalías y los costos por confirmar tienen estado propio: hay que guardarlos |
| Temporizador (systemd timer, cron, `setInterval`) | Corre a hora fija | Descartado: hay una alternativa sin temporizador que cumple (RNF-28) |

## Decisión
1. **`src/backend/daily/`**: una lista de tareas diarias, idempotentes. Un middleware las corre en el
   **primer pedido de cada día** (hora de Argentina): un `INSERT` condicional en `daily_run(day)` decide
   qué instancia las corre, así corren una sola vez también cuando haya dos instancias (producción, ADR-0021).
2. **Tareas:**
   - **Costos fijos recurrentes:** crea los del mes en curso que falten, como «por confirmar»
     (clave única: costo recurrente + mes). Si el sistema no se usó un mes, se crean igual al volver.
   - **Pedidos atrasados:** abre la anomalía de cada pedido enviado con la fecha esperada vencida
     (clave única: pedido), y la cierra si el pedido se recibe o se cancela (eso ocurre en la acción
     misma, no aquí).
   - `storage.used` (ADR-0024).
3. Las tareas corren **después** de responder el pedido que las disparó; si fallan, se escriben en el
   registro del servicio (con tope, ADR-0045) y se reintentan en el próximo pedido.

## Justificación
- **KISS y agentes:** una carpeta con una lista; cada tarea es una función idempotente que se prueba
  sola.
- **RNF-14 y RNF-16:** nada corre por reloj ni con el sistema sin uso.

## Lo que se pierde
- Un pedido atrasado aparece como anomalía recién en el primer uso del día siguiente a su fecha.
- **Se revisa si** una tarea diaria tarda más de `time.server` (0,2 s): pasa a correr en partes.

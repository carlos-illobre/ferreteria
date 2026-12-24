# ADR-0037 — Tareas del negocio sin temporizadores: en el primer pedido del día

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RF-RE-03, RF-CO-06, RF-LP-02, RF-LP-04; RNF-14, RNF-16, RNF-28;
  ADR-0024, ADR-0025, ADR-0026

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
| Temporizador (systemd timer, cron, `setInterval`) | Corre a hora fija | Hay una alternativa por eventos que cumple (RNF-28) |

## Decisión
1. **`src/backend/daily/`**: una lista de tareas diarias idempotentes. Un middleware las corre en el
   **primer pedido con sesión de cada día** (hora de Argentina; los pedidos anónimos no las disparan); un `INSERT` condicional en `daily_run(day)` decide
   quién las corre, así corren una sola vez también con dos instancias (producción, ADR-0021).
2. **Tareas:**
   - **Costos fijos recurrentes:** crea los del mes en curso que falten, como «por confirmar» (clave
     única: costo recurrente + mes). Si el sistema no se usó un mes, se crean igual al volver.
   - **Pedidos atrasados:** abre la anomalía de cada pedido enviado con la fecha esperada vencida (clave
     única: pedido). La cierra la acción que recibe o cancela el pedido.
   - `storage.used` y `db.growthPerMonth` (ADR-0024).
   - **Errores de la aplicación ya revisados:** borra los que cumplieron sus años (RF-AN-10, ADR-0052 §3).
   - **Imágenes sin usar:** borra las subidas hace más de un día que ninguna fila nombra (ADR-0026 §7).
3. Las tareas corren **después** de responder el pedido que las disparó; si una falla, se escribe en el
   registro del servicio (con tope, ADR-0045) y en Anomalías (ADR-0052 §4), las demás corren igual y solo esa se
   reintenta en el próximo pedido.

## Justificación
- **Seguridad y disponibilidad (RNF-16, RNF-28):** nada corre por reloj ni con el sistema sin uso.
- **Agentes y KISS:** una carpeta con una lista; cada tarea es una función idempotente que se prueba sola.

## Lo que se pierde
- Un pedido atrasado aparece como anomalía recién en el primer uso del día siguiente a su fecha.

## Se revisa si
Una tarea diaria tarda más de `time.server` (0,2 s): pasa a correr en partes.

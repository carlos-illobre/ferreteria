# Proceso SDD — registro del experimento

Esta carpeta documenta **el proceso de desarrollo**, no el producto. Es genérica a propósito:
no describe funcionalidades del sistema que se está construyendo, sino cómo se trabajó entre la
persona responsable del proyecto y el agente de IA, qué funcionó, qué no y qué conviene repetir.

Objetivo: que al final del proyecto se procesen estos datos en bruto para obtener un proceso de
desarrollo optimizado para el próximo proyecto. Hasta entonces, **ningún agente los lee** salvo
que el responsable lo pida: solo se escriben.

| Archivo | Contenido |
|---|---|
| [`bitacora.md`](bitacora.md) | Registro cronológico de los pasos importantes del proceso y de la interacción |
| [`lecciones.md`](lecciones.md) | Conclusiones consolidadas: mejores prácticas y cosas a evitar (se actualiza a medida que avanza) |

**Regla para agentes (automática, sin que el usuario lo pida):**

1. Registrar en `bitacora.md` todo lo que enseñe algo sobre el proceso, en cuanto pase:
   - **Le gustó:** lo que el usuario aprueba o elogia de cómo se trabajó;
   - **Corrección:** lo que el usuario corrige, con lo que hizo el agente y lo que esperaba;
   - **Arrepentimiento:** lo que el usuario lamenta haber decidido o pedido, en este proyecto o
     en uno anterior, y qué haría distinto;
   - **Decisión de proceso:** cambios en cómo se trabaja (etapas, reglas, herramientas).
2. Cada entrada nombra esas etiquetas tal cual, para que otro agente las pueda filtrar.
3. Si deja una enseñanza, actualizar `lecciones.md` (práctica que funcionó o cosa a evitar).
4. Los cambios de esta carpeta se suben **directo a `main`**, sin PR ni aprobación del usuario, en
   cuanto se escriben.
5. Sin detalles del dominio del producto ni datos sensibles: el archivo lo va a analizar un
   agente para mejorar el proceso del próximo proyecto.

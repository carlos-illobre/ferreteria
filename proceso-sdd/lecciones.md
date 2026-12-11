# Lecciones del proceso (vivo)

> Conclusiones consolidadas a partir de [`bitacora.md`](bitacora.md). Se reescribe a medida que
> aparecen nuevas evidencias. Cada lección indica la entrada de la bitácora que la respalda.

## Prácticas que funcionaron

| # | Práctica | Evidencia |
|---|---|---|
| B-1 | Separar el trabajo en **fases con roles explícitos** (analista → casos de uso → PM → UX → código) y no adelantar código. | E1 |
| B-2 | Documentar **lo entendido** antes de preguntar: situación actual, objetivo, actores, reglas con ID, glosario e **interpretaciones explícitas**. | E2 |
| B-3 | Cada pregunta con una **propuesta por defecto**; marcar las críticas. El usuario puede responder "OK". | E2, E4 |
| B-4 | Cerrar cada entrega con un **resumen numerado de las preguntas críticas** en el chat (≈10). Es lo que el usuario responde. | E4 |
| B-5 | Registrar las respuestas como **decisiones con ID** y sus consecuencias, en un documento nuevo que prevalece sobre los anteriores. | E4 |
| B-6 | Pedir **muestras reales** de los datos de entrada y analizarlas; convertirlas en casos de prueba. | E4 |
| B-7 | Toda decisión técnica que aparece en el análisis va a un **ADR en estado "Propuesto"**, para que el usuario la valide sin frenar el análisis. | E2 |
| B-8 | **Branches atómicos y descriptivos**, uno por documento o tema, para facilitar revisión y comentarios. | E2 |
| B-9 | Avisar cada branch **listo para revisión** con su contenido y el orden de merge sugerido. | E6 |
| B-10 | Tener una **constitución**: documento de máxima jerarquía con las reglas del proceso y de la interacción. | E7 |
| B-11 | Usar un **vocabulario cerrado de respuestas** (SI = regla inamovible, OK = idea modificable por el agente, NO = rechazo) y registrar cada decisión con su tipo. | E7 |
| B-12 | Cuando el usuario contradice una recomendación, **exponer las desventajas** y una alternativa antes de registrar la decisión; dejarla pendiente hasta que la confirme. | E7 |
| B-14 | Acordar al inicio la **unidad de revisión** y, si es el PR, abrirlo en el mismo momento en que se sube el branch, con resumen y orden de merge. | E8 |
| B-13 | Facilitar las respuestas (agrupar preguntas en bloques que se respondan con una palabra) **sin reemplazarlas** por supuestos. | E7 |

## Cosas a evitar

| # | Evitar | Evidencia |
|---|---|---|
| A-1 | Usar nombres de branch autogenerados o genéricos cuando el usuario pidió nombres descriptivos. | E2 |
| A-2 | Empezar a subir trabajo en un repositorio vacío sin crear antes `main`. | E3 |
| A-3 | Publicar material recibido sin revisarlo (puede contener datos personales de terceros). | E4 |
| A-4 | Proponer soluciones que requieran **configuración o carga manual** cuando el usuario prioriza la automatización; preferir alternativas automáticas o generadas. | E4 |
| A-5 | Dar por aceptada **cualquier** propuesta sin respuesta explícita, ni siquiera preguntando si se pueden aceptar en bloque. Lo pendiente se vuelve a preguntar. | E4, E7 |
| A-6 | Aceptar en silencio una decisión que contradice la recomendación del agente. | E7 |
| A-7 | Aplicar una regla nueva de forma retroactiva sin confirmar (ej. clasificar decisiones viejas sin preguntar). | E7 |

## Preguntas abiertas sobre el proceso

- ¿Cuántas rondas de preguntas hacen falta hasta tener requerimientos estables?
- ¿El usuario revisa y comenta los documentos en los branches, o sigue respondiendo por chat?
- ¿Cuánto del código final se puede regenerar solo desde la documentación?

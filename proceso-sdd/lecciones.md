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
| B-14 | **Branch por tarea con commits chicos; PR solo cuando la tarea está terminada**, con resumen de los commits. Trabajo nuevo, branch nuevo desde `main`. | E8, E9 |
| B-15 | Especificación **por tema y en estado actual**, concisa, pensada para que la lea un agente; la historia queda en git. | E9 |
| B-16 | Un **único documento vivo de preguntas abiertas**; cada requisito indica su tipo y las preguntas de las que depende. | E9 |
| B-18 | Durante el análisis, tomar el material visual del usuario como **referencia funcional**; lo estético se deja para la etapa de UI/UX. | E10 |
| B-19 | Si el trabajo nuevo depende de un PR sin mergear, abrir un **PR apilado** y avisar el orden de merge. | E10 |
| B-20 | Verificar por cuenta propia el estado del repositorio (PRs mergeados, branches) al empezar cada turno. | E11 |
| B-21 | Las preguntas que el usuario debe responder van **completas en el chat**; el documento es el respaldo. | E9, E11 |
| B-22 | En el MVP, proponer por defecto **lo mínimo**; lo que no se pidió explícitamente se propone "fuera del MVP". | E12 |
| B-23 | Incluir una funcionalidad no pedida solo si su especificación cuesta **pocas preguntas**. | E12 |
| B-24 | Si una respuesta nueva contradice una regla SI anterior, pedir **confirmación explícita** del cambio. | E12 |
| B-25 | Al cuestionar, dar **desventajas concretas + una alternativa**: fue aceptada en 5 de 7 casos. | E13 |
| B-26 | Acordar qué artefactos necesitan revisión; los que no afectan al producto pueden ir directo a la rama principal. | E13 |
| B-27 | Casos de uso como **unidad de trabajo de un agente**: un archivo por CU, mecanismos transversales aislados, dependencias duras y blandas, olas en paralelo. | E14 |
| B-28 | Verificar la cobertura requisito → caso de uso con un script. | E14 |
| B-29 | Al cerrar una etapa, verificar que su artefacto alcance para **el agente de la etapa siguiente**; separar los huecos en "decide el usuario" y "propone el agente". | E15 |
| B-30 | Entre casos de uso y maquetas, un **mapa de pantallas** (aparato, CU, datos, acciones, estados). | E15 |
| B-31 | Paralelizar con **un archivo por unidad de trabajo** y un solo dueño por archivo compartido; al cerrar cada ola, una pasada de **reutilización** para sacar lo repetido. | E21 |
| B-32 | Cuando el código ya iguala a la maqueta, quedarse con **una sola referencia visual** y proteger cada estado con pruebas visuales. | E22 |
| B-33 | Antes de la arquitectura, pedir al usuario un **ranking de criterios** y justificar cada ADR contra él. | E23 |
| B-34 | Decidir sobre recursos con **mediciones en el entorno real**, no con cifras de referencia. | E23 |
| B-35 | Los números no funcionales que da el usuario se convierten en **indicadores medidos** para ajustar la arquitectura. | E23 |
| B-36 | ADR en **estado vigente**, sin historia; la historia queda en git. | E25 |
| B-37 | Pruebas que nacen de los requerimientos; el código que ninguna prueba ejercita **se elimina**, no se cubre. | E26 |
| B-38 | Al cerrar la arquitectura, **cruzar ADR ↔ casos de uso** para encontrar los estados visibles que la arquitectura introdujo. | E27 |
| B-39 | Registrar en la bitácora, sin que se pida, lo que le gusta al usuario, sus correcciones y sus arrepentimientos, con etiquetas fijas para que otro agente las analice, y subirlo directo a la rama principal. | E28, E29 |
| B-17 | Decisiones técnicas tempranas como **ADR preliminares**; los formales, en una fase de arquitectura posterior a UX. | E9 |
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
| A-8 | Organizar documentos por **ronda de preguntas** o por fecha: el lector futuro solo necesita el requisito. | E9 |
| A-9 | Abrir el PR antes de terminar la tarea, o seguir subiendo commits a un branch con PR. | E8, E9 |
| A-10 | Remitir al usuario a un documento ("están en tal archivo", "§X del PR Y") en lugar de transcribir lo que tiene que leer o responder. | E9, E11 |
| A-11 | Esperar a que el usuario informe el estado del repositorio cuando se puede consultar. | E11 |
| A-12 | Hacer preguntas de arquitectura o implementación durante el análisis funcional. | E12 |
| A-13 | Proponer métricas o reglas que no se pueden calcular con los datos que el sistema tendrá. | E12 |
| A-7 | Aplicar una regla nueva de forma retroactiva sin confirmar (ej. clasificar decisiones viejas sin preguntar). | E7 |
| A-14 | En una pantalla de presentación, usar cifras o promesas que el producto no puede respaldar (estadísticas inventadas, funciones fuera del alcance). | E17 |
| A-15 | Ampliar un pedido por iniciativa propia (ej. al recibir un logo, cambiar también la paleta para que combine) sin preguntar: hacer solo lo pedido y ofrecer lo demás. | E17 |
| A-16 | Registrar una preferencia del usuario como regla absoluta («sin excepciones», «prohibido»): anotar la fuerza exacta que le dio. | E23 |
| A-17 | Interpretar una frase ambigua sobre caídas o disponibilidad sin preguntar a qué parte se refiere. | E23 |
| A-18 | Proponer porcentajes de cobertura sin justificación; llevan a pruebas que solo cubren líneas. | E26 |
| A-19 | Dejar la bitácora sin actualizar durante varias etapas; la entrada se escribe y se sube en cuanto pasa. | E28 |

## Preguntas abiertas sobre el proceso

- ¿Cuántas rondas de preguntas hacen falta hasta tener requerimientos estables? → En este proyecto, ~5 intercambios y ~80 preguntas (E13).
- ¿El usuario revisa y comenta los documentos en los branches, o sigue respondiendo por chat?
- ¿Cuánto del código final se puede regenerar solo desde la documentación?

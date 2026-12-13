# Bitácora del proceso

Formato de cada entrada: **qué pasó** · **reacción del usuario** · **aprendizaje**.
Las entradas no hablan del producto, solo del proceso.

---

## Entrada 1 — Pedido inicial y encuadre del proceso

- **Fase:** 0 — Inicio.
- **Qué pasó:** el usuario describió el producto en un solo mensaje largo, en lenguaje natural,
  mezclando necesidades, reglas de negocio, restricciones de hardware, preferencias de UX y
  aspiraciones. Definió explícitamente el proceso:
  1. el agente asume el rol de **Business Analyst** y hace todas las preguntas necesarias hasta
     tener los requerimientos funcionales completos y sin contradicciones;
  2. los requerimientos se agrupan en **casos de uso** que permitan desarrollar por etapas;
  3. el agente asume el rol de **Project Manager** y divide el trabajo en tareas e hitos visualizables;
  4. recién después viene **UI/UX** (maquetas) y luego el código;
  5. las decisiones técnicas que aparezcan se registran como **ADR**;
  6. la documentación es más importante que el código: el código debe poder tirarse y regenerarse
     desde la documentación.
- **Restricciones de trabajo fijadas:** `main` es el único ambiente (pruebas); todo se sube en
  branches **chicos y descriptivos** para revisión, comentarios y merge por parte del usuario.
- **Aprendizaje:** el usuario trae una visión rica pero desordenada; el valor del agente en esta
  fase es **estructurar, detectar contradicciones y preguntar**, no proponer soluciones técnicas.

## Entrada 2 — Primera entrega del analista

- **Qué hizo el agente:** creó un documento de entendimiento (situación actual, objetivo, actores,
  módulos, reglas de negocio con identificadores, glosario, interpretaciones y contradicciones
  detectadas), un documento de preguntas (~90 preguntas agrupadas por módulo, **cada una con una
  propuesta por defecto** y las críticas marcadas con ⭐) y 4 ADR iniciales en estado "Propuesto".
  En el chat resumió las **10 preguntas más críticas** en una lista numerada.
- **Error del agente:** empezó a trabajar en un branch con nombre autogenerado y no descriptivo,
  contradiciendo una instrucción explícita del pedido inicial.
- **Reacción del usuario:** lo corrigió de inmediato, a mitad del trabajo: "el nombre no es
  descriptivo, borralo y usá branches descriptivos y atómicos".
- **Corrección:** se reorganizó todo en 4 branches atómicos (uno por documento), con prefijo de
  tipo (`docs/...`) y nombre descriptivo.
- **Aprendizaje:** las convenciones de trabajo que el usuario pide (nombres de branches, tamaño de
  los cambios) pesan tanto como el contenido. Leerlas y aplicarlas **antes** de la primera acción.

## Entrada 3 — Repositorio vacío

- **Qué pasó:** el repositorio no tenía ningún commit ni rama `main`. Los branches se subieron sin
  una base, y el primero quedó como rama por defecto.
- **Reacción del usuario:** pidió crear `main` y dejarla como principal.
- **Limitación encontrada:** el agente pudo crear `main`, pero no cambiar la rama por defecto del
  repositorio (el entorno no permite modificar la configuración del repositorio); lo tiene que
  hacer el usuario desde la configuración de GitHub.
- **Aprendizaje:** al empezar en un repositorio vacío, **crear primero `main` con un commit
  mínimo** (README) y recién después los branches de trabajo. Avisar desde el principio qué
  acciones de configuración tendrá que hacer el usuario.

## Entrada 4 — Respuestas a la ronda 1

- **Cómo respondió el usuario:** respondió **en el chat**, numerando sus respuestas según la lista
  de 10 preguntas críticas del resumen; no comentó el documento completo de preguntas.
- **Patrones en las respuestas:**
  - aceptó varias propuestas por defecto con un "me parece bien";
  - rechazó una propuesta que implicaba **configuración manual** por pantalla y propuso en cambio
    que la variabilidad se resuelva **generando código con IA** y desplegándolo por el flujo normal
    de branches. Refuerza un principio del pedido: minimizar el trabajo manual;
  - redujo alcance con decisiones claras de MVP ("para el MVP no…");
  - resolvió una contradicción detectada diciendo que el dato **no se conoce** y que lo decidirá
    el usuario final en el momento: aceptar "no se sabe" como respuesta válida y diseñar para eso.
- **Material entregado:** archivos reales de ejemplo. Uno de ellos contenía información personal de
  terceros (captura de una casilla de correo) que no aportaba al análisis: el agente **no lo
  subió** y explicó por qué.
- **Aprendizaje:**
  - Las preguntas con **propuesta por defecto** permiten respuestas cortas y rápidas.
  - El **resumen corto de preguntas críticas en el chat** es lo que efectivamente se responde; el
    documento largo funciona como respaldo. Las preguntas no críticas quedan sin respuesta
    explícita → hay que preguntar si se dan por aceptadas las propuestas.
  - Pedir **datos reales de ejemplo** temprano: revelan casos que la descripción verbal no menciona.
  - Revisar todo material recibido antes de publicarlo, aunque el usuario diga que no es confidencial.

## Entrada 5 — Pedido de registro del proceso

- **Qué pasó:** el usuario pidió llevar esta bitácora genérica, sin referencias al producto, para
  evaluar al final si el proceso es extrapolable y para que otros agentes aprendan.
- **Aprendizaje:** el proyecto es a la vez un producto y un **experimento de proceso**. Conviene
  registrar el proceso desde el primer día; reconstruirlo después pierde detalle.

## Entrada 6 — Aviso de branches listos para revisión

- **Qué pasó:** el usuario pidió que el agente **avise explícitamente** cada vez que un branch queda
  listo para revisar y aprobar.
- **Aprendizaje:** el usuario es el revisor y el que mergea; el agente debe cerrar cada entrega con
  una **lista de branches listos**, con qué contiene cada uno y en qué orden conviene mergearlos.

## Entrada 7 — Respuestas a la ronda 2 y nuevas reglas de interacción

- **Qué pasó:** el usuario respondió la lista corta de la ronda 2 con respuestas de una palabra
  ("ok", "si", "no") más algunas aclaraciones. En la misma respuesta fijó **tres reglas de proceso**:
  1. **Nunca dar nada por aceptado por defecto.** El agente había preguntado si las propuestas sin
     respuesta podían considerarse aceptadas; la respuesta fue un "no" rotundo: lo que falte
     responder se vuelve a preguntar, todas las veces que haga falta.
  2. **Cuestionar antes de aceptar.** Si una respuesta contradice la recomendación del agente, este
     debe exponer las desventajas de esa decisión antes de registrarla. El usuario espera un
     interlocutor crítico, no un ejecutor.
  3. **Semántica de las respuestas:**
     - **OK** = "me gusta la idea, aplicala si se puede hacer bien". No es una restricción: el agente
       puede cambiarla **por su cuenta** si encuentra algo mejor o si trae consecuencias negativas.
     - **SI** = **regla inamovible**, restricción para todo requerimiento futuro. Se puede cuestionar,
       pero hace falta un argumento muy fuerte y aprobación explícita del usuario.
- **Pedido adicional:** que estas reglas queden en una **constitución** del proyecto (documento de
  más alto nivel, que prevalece sobre todos los demás) además de en esta bitácora.
- **Qué hizo el agente:**
  - creó la constitución con estas reglas y las de trabajo ya acordadas;
  - registró cada decisión **con su tipo** (SI/OK/NO);
  - cuestionó una respuesta que agregaba carga manual, explicando sus riesgos y una alternativa, y la
    dejó **pendiente** en lugar de registrarla;
  - para las decisiones anteriores a esta regla **propuso** una clasificación SI/OK pero no la
    aplicó: pidió confirmación;
  - volvió a preguntar todas las preguntas pendientes, agrupadas en bloques para que se puedan
    responder de a bloque.
- **Aprendizaje:**
  - Pedir que el usuario acepte propuestas en bloque "por defecto" **fue un error de enfoque**: el
    usuario quiere control explícito sobre cada decisión. Conviene facilitar la respuesta (bloques,
    respuestas de una palabra) sin reemplazarla.
  - Un vocabulario cerrado de respuestas (SI/OK/NO) con semántica definida **reduce la ambigüedad**
    y le da al agente un margen de autonomía claro: puede mejorar lo que es OK sin consultar.
  - Las reglas sobre cómo interactuar valen tanto como los requerimientos: hay que formalizarlas
    en un documento de máxima jerarquía (constitución), no solo recordarlas en la conversación.

## Entrada 8 — Branches sin pull request

- **Qué pasó:** el agente subía branches y avisaba, pero no abría pull requests (su regla por
  defecto es no abrirlos sin un pedido explícito). El usuario vio los branches en GitHub sin PR y
  preguntó si se estaban armando bien.
- **Corrección:** se abrió un PR por branch, con resumen y orden de merge sugerido.
- **Aprendizaje:** cuando el usuario dice que va a "revisar y aprobar", espera **pull requests**.
  Acordar al inicio la unidad de revisión (branch, PR, documento) y abrir el PR junto con el push.

## Entrada 9 — Flujo de PR, documentación concisa y fase de arquitectura

- **Qué pasó:** el usuario aprobó y mergeó todos los PR y borró los branches. Después corrigió tres
  aspectos del proceso:
  1. **Branch = tarea; PR = tarea terminada.** Los commits se van subiendo al branch mientras se
     trabaja; el PR se abre **solo** cuando la tarea está completa, porque el usuario revisa el
     estado final y borra el branch al mergear. Un branch grande está bien si sus commits son chicos.
     (El agente había interpretado mal el pedido anterior: abrió PRs con trabajo que seguía cambiando.)
  2. **La documentación es para agentes futuros:** debe ser concisa y reflejar el estado actual. A
     nadie le importará en qué ronda de preguntas surgió un requisito; documentos organizados por
     "ronda" agregan tokens sin valor.
  3. **Las decisiones técnicas del análisis son preliminares:** habrá una fase de diseño
     arquitectónico (después de UI/UX) que producirá los ADR formales a partir de toda la
     especificación. Los ADR del análisis son de tipo OK.
- **Otras señales del usuario:**
  - aceptó una alternativa propuesta por el agente después de que este **cuestionó** su decisión
    original: la regla "cuestionar antes de aceptar" dio resultado en su primer uso;
  - pidió el nombre exacto del documento cuando el agente lo citó solo como "§3 del PR 6": las
    referencias tienen que ser **autocontenidas** o llevar la ruta del archivo;
  - adelantó un boceto visual de una pantalla antes de la etapa de UX; el agente lo guardó como
    referencia y detectó textos del boceto que contradecían requisitos ya decididos.
- **Qué hizo el agente:** reorganizó la especificación en un branch con un commit por paso
  (constitución, visión, requisitos por módulo con su tipo, un único documento vivo de preguntas,
  ADR preliminares) y abrió el PR al terminar.
- **Aprendizaje:**
  - Organizar la especificación por **tema** (módulo/requisito) y no por **cronología** (rondas).
  - Mantener las preguntas abiertas en **un solo documento que se achica**, y marcar en cada
    requisito su tipo y las preguntas de las que depende.
  - En el chat, citar documentos por **ruta** o transcribir lo necesario; nunca "la sección X del PR Y".
  - Cuando el usuario adelanta material de una fase futura, guardarlo como referencia y
    contrastarlo con lo ya decidido.

## Entrada 10 — Primer uso del vocabulario SI/OK

- **Qué pasó:** el usuario respondió todo con el vocabulario acordado ("Q-01 SI, Q-02 SI, Q-03 OK…").
  Usó **OK** con su significado exacto: "por ahora está bien la alternativa, pero si se te ocurre
  algo mejor podés cambiarla". Aclaró que una imagen que mandó durante el análisis era solo para
  mostrar el **comportamiento** de una pantalla, no su diseño ni sus textos.
- **Detalle de flujo:** el PR anterior seguía sin mergear y el trabajo nuevo dependía de él. El agente
  abrió un branch encima de ese y un PR con base en ese branch, indicando el orden de merge.
- **Aprendizaje:**
  - Con IDs estables y un vocabulario cerrado, una ronda completa de decisiones entra en una línea.
  - Durante el análisis, el material visual que manda el usuario se toma como **referencia
    funcional**: las diferencias de diseño o de textos se anotan para la etapa de UI/UX, no se
    preguntan ahora.
  - Si hay trabajo que depende de un PR sin mergear, usar un **PR apilado** (base = branch del PR
    anterior) y avisar el orden de merge, en lugar de esperar o mezclar tareas.

## Entrada 11 — Verificar el estado por cuenta propia y transcribir las preguntas

- **Qué pasó:** el usuario hizo dos correcciones:
  1. **No esperar a que avise que mergeó los PR:** el agente tiene que verificarlo directamente en
     el repositorio antes de seguir.
  2. **Transcribir las preguntas en el chat.** El agente había indicado "Q-04 a Q-67 están en el
     documento"; el usuario respondió que sin verlas no sabe cuáles son. Es la segunda vez que pasa
     algo parecido (antes con una referencia a "§3 del PR 6").
- **Aprendizaje:**
  - Al empezar cada turno, consultar el estado real del repositorio (PRs mergeados, branches
    borrados) en lugar de preguntarlo o suponerlo.
  - Toda pregunta que se espera que el usuario responda **va escrita completa en el chat**. El
    documento es el respaldo para agentes, no la interfaz con el usuario.

## Entrada 12 — Respuesta masiva y fronteras entre etapas

- **Qué pasó:** el agente transcribió 64 preguntas en el chat y el usuario respondió **todas en un
  solo mensaje**, por ID. Patrones:
  - **Reducción de alcance agresiva:** unas 15 respuestas fueron "fuera del MVP" o "no aplica al MVP".
  - **Rechazo de preguntas fuera de etapa:** dos preguntas eran de arquitectura (retención de fotos,
    respaldos) y el usuario las marcó como "no es funcional"; reformuló una en clave funcional
    ("¿se quieren consultar las fotos?").
  - **Respuesta con contrapregunta:** ante una métrica mal definida ("% de avance del inventario"),
    el usuario preguntó cómo se calcularía el 100%. La propuesta no estaba bien pensada.
  - **Criterio de inclusión por costo de especificación:** "si hacen falta pocas preguntas para
    definirlo, entra en el MVP; si no, queda afuera".
  - **Reglas globales nuevas** en medio de respuestas puntuales (ej. "ningún valor fijo en el código").
  - **Reglas de negocio que cambian decisiones anteriores** (ej. de qué costo parte el precio de venta),
    algunas en conflicto con criterios ya decididos.
- **Qué hizo el agente:** pasó las respuestas a los requisitos por módulo; marcó `[EN REVISIÓN]`
  los requisitos cuyas respuestas cuestionó (art. 5); detectó un conflicto entre una respuesta nueva
  y un requisito SI anterior y pidió confirmación explícita en lugar de aplicarlo; propuso tipos
  SI/OK para las respuestas dadas con texto libre.
- **Aprendizaje:**
  - Un usuario comprometido responde **listas largas sin problema** si están completas en el chat,
    numeradas y con una propuesta en cada una.
  - **No mezclar etapas:** en el análisis funcional no se pregunta cómo se implementa (retención,
    respaldos, tecnologías); se pregunta qué necesita el usuario.
  - Antes de proponer una métrica, verificar que sea **calculable con los datos que el sistema va a tener**.
  - Por defecto, el MVP debe ser **mínimo**: proponer "fuera del MVP" para lo que no se pidió
    explícitamente ahorra rondas.
  - Cuando una respuesta nueva contradice una regla SI anterior, no aplicarla en silencio: pedir
    confirmación explícita.

## Entrada 13 — Cuestionamientos aceptados y cierre de las preguntas funcionales

- **Qué pasó:** el usuario aceptó con OK las tres alternativas propuestas al cuestionar sus
  respuestas, confirmó con SI un cambio a una regla SI anterior y aceptó con un solo "SI a todo" los
  tipos propuestos. Con esto **no quedaron preguntas funcionales pendientes**. Además decidió que el
  registro del proceso no necesita su revisión: se sube directo a `main`, sin branch ni PR.
- **Métrica del análisis hasta aquí:** ~5 intercambios de preguntas y respuestas; ~80 preguntas en
  total; 7 cuestionamientos (art. 5), de los cuales el usuario aceptó la alternativa del agente en 5.
- **Aprendizaje:**
  - **Cuestionar con desventajas concretas y una alternativa** funciona: el usuario la aceptó la
    mayoría de las veces y sin fricción. Es una de las prácticas de mayor valor del proceso.
  - Cuando el usuario reconoce que la propuesta del agente es lo que buscaba, lo dice ("esa es la
    idea"): las propuestas por defecto bien pensadas aceleran mucho.
  - El usuario decide qué necesita su revisión: los artefactos que no afectan al producto (el
    registro del proceso) pueden ir directo a la rama principal.

## Entrada 14 — Casos de uso como unidades de trabajo para agentes

- **Qué pidió el usuario:** agrupar los requisitos en casos de uso que sirvan como **unidad de
  trabajo para un agente**: tan grandes como para abarcar todo lo fuertemente relacionado y tan
  chicos como para que varios agentes trabajen en paralelo, con las dependencias explícitas.
- **Qué hizo el agente:**
  - un archivo por caso de uso (un agente carga solo el suyo), con requisitos, flujos, dependencias,
    anomalías que genera y parámetros que registra;
  - separó los **mecanismos transversales** (acceso, parámetros, anomalías, buscador, cálculo
    explicado) como casos de uso propios que los demás reutilizan;
  - distinguió dependencias **duras** (necesita el otro para funcionar) de **blandas** (se puede
    desarrollar con un sustituto), lo que adelanta varios casos de uso a la primera ola;
  - calculó **olas de trabajo en paralelo** a partir del grafo;
  - verificó con un script que cada requisito quedara asignado a un solo caso de uso;
  - dejó como condición previa que la arquitectura defina el modelo de datos común.
- **Interacción:** mientras el agente trabajaba, el usuario pidió el listado completo de requisitos
  para dimensionar el alcance total. Lo útil para el usuario es una **vista completa y breve**, no
  los archivos por módulo.
- **Aprendizaje:**
  - Diseñar los casos de uso pensando en **quién los va a ejecutar** (agentes en paralelo) cambia la
    granularidad: los mecanismos compartidos se aíslan primero y se separa "dura" de "blanda".
  - Verificar la cobertura requisito → caso de uso con un script, no a ojo.
  - Al cerrar una etapa, ofrecer al usuario una vista resumida del alcance total.

## Entrada 15 — ¿Alcanzan los casos de uso para maquetar? Reordenamiento de etapas

- **Qué pasó:** el usuario preguntó si los casos de uso tenían el detalle suficiente para que un
  agente armara las maquetas. El agente respondió que no del todo y separó lo que faltaba en dos:
  **decisiones funcionales** que solo el usuario puede tomar (las preguntó: cómo se conectan los dos
  aparatos, qué tarea va en cuál, qué pantalla aparece al entrar, qué datos se ven de cada producto)
  y **decisiones de diseño** que un agente de UX puede proponer (mapa de pantallas, estados, textos,
  identidad visual). Propuso empezar la etapa de UX con un **mapa de pantallas** antes de las maquetas.
- **Reacción del usuario:** respondió las preguntas funcionales y **adelantó la etapa de UI/UX antes
  del plan de proyecto**.
- **Aprendizaje:**
  - Antes de pasar de etapa, preguntarse si el artefacto alcanza para **el agente de la etapa
    siguiente**. Una pregunta del usuario lo reveló a tiempo.
  - Separar los huecos en "decide el usuario" y "propone el agente de la etapa siguiente" evita
    tanto inventar como preguntar de más.
  - El orden de las etapas no es fijo: el usuario lo ajusta según lo que necesita ver primero.
    Conviene que el plan venga después de saber cómo serán las pantallas.

## Entrada 16 — Inicio de la etapa UI/UX con un mapa de pantallas

- **Qué pasó:** con todas las preguntas funcionales respondidas, el agente abrió la etapa UI/UX con
  un **mapa de pantallas** en lugar de ir directo a las maquetas: principios de diseño derivados de la
  constitución, navegación, componentes comunes, cada pantalla con sus datos, acciones y estados, y
  una verificación de que todo caso de uso tiene pantalla.
- **Detalle de flujo:** el trabajo dependía de dos PR todavía abiertos; se encadenó como PR apilado
  sobre ellos, con el orden de merge indicado.
- **Aprendizaje:** los componentes comunes (buscador, fórmula explicada, teclado) aparecen al mapear
  las pantallas; definirlos antes de maquetar evita que cada pantalla los invente distinto.

## Entrada 17 — Maquetas navegables publicadas para aprobar el diseño

- **Qué pasó:** el usuario validó el mapa de pantallas (con respuestas SI y OK) y pidió maquetas
  **navegables y publicadas** (no capturas sueltas), en computadora y celular con un selector entre
  ambas, modo claro y oscuro, animaciones apagables y un estilo visual de referencia. Fijó además un
  **perfil de usuario por dispositivo**: en la computadora alguien que aprende (ayudas en cada parte,
  sin espacios vacíos) y en el celular alguien experto (minimalista, sin ayudas). Aclaró que la
  calidad del código no importa en esta etapa: solo lo visual.
- **Cómo se trabajó:**
  - Un generador arma las dos versiones de cada pantalla desde una sola fuente, así la función no se
    separa entre dispositivos y solo cambia la disposición.
  - El agente hizo primero una pantalla modelo y el marco común; después repartió las demás entre
    agentes en paralelo con el modelo como referencia, y revisó capturas en claro y oscuro.
  - La publicación se hace con un flujo automático que despliega cada push de la rama, para que el
    usuario vea el diseño antes de aprobar el PR.
- **Aprendizaje:**
  - Para aprobar diseño, el usuario necesita **navegar**, no leer: una maqueta publicada reemplaza
    descripciones largas.
  - Definir el perfil de quien usa cada dispositivo ordena todas las decisiones de densidad y ayuda.
  - Una pantalla modelo antes de paralelizar mantiene la coherencia entre agentes.
  - La pantalla de entrada que también presenta el producto exige **no exagerar**: cifras y
    promesas solo verificables con lo que el MVP realmente hace.

## Entrada 18 — Cierre de las maquetas y una etapa de diseño solo para la UI

- **Qué pasó:** con la maqueta de computadora aprobada como versión final, el usuario cerró la etapa
  de UI/UX y la declaró **fuente de verdad visual** (ante una contradicción, manda sobre la del
  celular). Pidió pasar a componentes de código, y el agente señaló que la constitución exigía antes
  un plan de proyecto y el diseño arquitectónico.
- **Decisión del usuario:** eliminó el plan de proyecto y reemplazó el diseño arquitectónico por un
  **diseño arquitectónico de UI**, sin backend y con todos los datos como mocks. Después viene una
  **construcción solo del frontend**, y las etapas siguientes se definen al terminar.
- **Por qué:** en experiencias anteriores, al empezar a programar no se respetaba la maqueta y hubo
  que rehacer todo. Asegurar primero que los componentes de código igualan la calidad gráfica de la
  maqueta evita ese retrabajo antes de pensar el backend.
- **Aprendizaje:**
  - Cuando la maqueta es el entregable más valioso, conviene **probar que el código la puede igualar**
    antes de invertir en arquitectura general.
  - Las pruebas visuales contra la maqueta son **provisorias**: sirven mientras se construyen los
    componentes y desaparecen con la maqueta.

## Entrada 19 — Diseño de la UI pensado para agentes y para el backend futuro

- **Qué pasó:**
  - El agente propuso tecnologías, una estructura de carpetas y convenciones de código en ADRs.
  - El usuario aprobó las tecnologías y preguntó si su lista de principios (KISS, YAGNI,
    responsabilidad única, convenciones fijas) ayudaba o perjudicaba a los agentes de IA.
- **Reacción del usuario:**
  - Avisó a mitad del trabajo que la misma carpeta de código va a tener el backend, y pidió dejar
    la división hecha para no mover archivos después.
  - Pidió llevar las prácticas de código a la constitución, para que rijan para cualquier código y
    no solo para el frontend.
- **Aprendizaje:**
  - Los principios ayudan a un agente cuando **reducen la búsqueda**:
    - organizar por caso de uso;
    - usar nombres únicos;
    - tener un glosario que traduzca la especificación al código.

    Fragmentar el código en archivos muy chicos perjudica, porque hay que abrir muchos para
    entender una sola cosa.
  - Una regla de código que no verifica una herramienta es solo una sugerencia. Los límites
    conviene ponerlos en el linter desde el primer día.
  - Conviene preguntar temprano **qué más va a vivir en el repositorio**. Reservar carpetas
    vacías (backend, código compartido) cuesta casi nada; moverlas después cuesta un PR entero.
  - Las prácticas de código van a la constitución como principios. Los números concretos van a
    un archivo de convenciones, para ajustarlos sin cambiar la constitución.

## Entrada 20 — Planificar con agentes en paralelo, solo si ahorra tiempo

- **Qué pasó:** el agente armó un plan de construcción pensado para trabajar de a una tarea por vez.
  El usuario preguntó si el plan permitía que varios agentes trabajaran en paralelo, y si eso
  ahorraría tiempo o lo aumentaría por retrabajo.
- **Reacción del usuario:** aceptó la recomendación del agente, que fue no paralelizar las tareas
  de la base y sí las que vienen después, en olas. Pidió que todo plan futuro analice la
  paralelización y la use solo cuando ahorre tiempo.
- **Aprendizaje:**
  - Paralelizar sobre una base que todavía cambia multiplica el retrabajo. Conviene una etapa de a
    una tarea por vez hasta que la base esté estable, y recién después trabajar en paralelo.
  - Antes de paralelizar hay que cerrar lo compartido: piezas genéricas completas, una sola tarea
    dueña de cada pieza compartida, y archivos comunes (rutas, menú) ya armados.
  - El límite real suele ser el ritmo de revisión de la persona, no la cantidad de agentes.

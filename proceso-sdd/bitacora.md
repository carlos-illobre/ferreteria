# Bitácora del proceso

Formato de cada entrada: **qué pasó** · **reacción del usuario** · **aprendizaje**. Desde la
entrada 29, la reacción se etiqueta como **Le gustó**, **Corrección**, **Arrepentimiento** o
**Decisión de proceso** (ver `README.md`).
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

## Entrada 21 — Construcción del frontend en olas paralelas

- **Qué pasó:**
  - Después de la base, hecha de a una tarea por vez, las pantallas se construyeron en olas de
    agentes en paralelo, una rama por pantalla.
  - Las ramas chocaban en archivos comunes. Se resolvió con **un archivo por pantalla**, así cada
    rama toca solo lo suyo.
  - Al terminar las olas, había mucho código repetido entre pantallas. Se hizo una revisión en
    pasos:
    1. listar lo repetido;
    2. sacar piezas compartidas, cada grupo de piezas con un solo dueño;
    3. hacer que las pantallas usen esas piezas;
    4. cerrar las opciones que faltaban, sin parches locales.
  - Se fijó un presupuesto de tamaño para la primera carga y una verificación que falla si se
    pasa.
- **Reacción del usuario:**
  - Pidió el máximo de agentes en paralelo **sin superposición**.
  - Pidió paridad completa entre computadora y celular, y aprobar los cambios del celular antes
    del PR.
  - Sacó las transiciones de página que no había pedido; solo dejó el fundido al cambiar el modo
    o la paleta.
- **Aprendizaje:**
  - El paralelismo funciona si la estructura de archivos lo permite: un archivo por unidad de
    trabajo y un solo dueño por archivo compartido.
  - Los agentes en paralelo **repiten código** aunque haya piezas comunes. Hay que planear una
    pasada de reutilización al final de cada ola, no confiar en que no pase.
  - Los límites que importan, como el tamaño o la complejidad, tienen que ser una verificación
    automática desde el principio.

## Entrada 22 — La aplicación aprobada reemplaza a la maqueta

- **Qué pasó:** con todas las pantallas aprobadas, se borró la maqueta. La aplicación pasó a ser la
  referencia visual. Las comparaciones provisorias contra la maqueta se reemplazaron por **pruebas
  visuales de la propia aplicación**, en las que cada pantalla y estado tiene su captura en modo
  claro y oscuro. Al armar esas pruebas aparecieron errores de diseño que nadie había visto, y se
  corrigieron antes de seguir.
- **Aprendizaje:**
  - Una referencia visual duplicada, maqueta y aplicación, termina divergiendo. Cuando la
    aplicación ya iguala a la maqueta, conviene quedarse con una sola.
  - Escribir pruebas visuales caso por caso obliga a mirar cada estado, y eso encuentra errores
    que la revisión general no ve.

## Entrada 23 — Arquitectura general: criterios del usuario y datos medidos

- **Qué pasó:**
  - El usuario fijó que la **única restricción** del arquitecto son los requerimientos
    funcionales. Todo lo demás, incluso usar el mismo lenguaje en el frontend y el backend, lo
    decide el arquitecto con una justificación técnica, y el usuario aprueba cada ADR.
  - Antes de las ADR, el agente hizo unas 30 preguntas no funcionales con números: volumen,
    horarios, aparatos, conectividad, tiempo de restauración.
  - El usuario pidió que esos números se midan en la aplicación, para ajustar la arquitectura con
    datos reales y mostrarlos más adelante en una pantalla de indicadores.
  - El usuario dio un **ranking de criterios** (seguridad y disponibilidad; batería y datos
    móviles; velocidad de respuesta; código pensado para agentes; disco; RAM; CPU), y cada
    decisión se justificó contra ese ranking.
  - Para elegir el lenguaje y el motor de contenedores, el agente **midió en el servidor real**.
    La medición mostró que el motor de contenedores consumía más memoria que la diferencia
    entre lenguajes, y eso cambió la decisión.
- **Correcciones del usuario:**
  - **Malinterpretación:** «puede estar caído una semana» se refería a la conexión del local,
    no al servidor.
  - **Exageración de la fuerza de una regla:**
    - el agente escribió «un solo usuario, sin excepciones», y era una preferencia;
    - el agente escribió «temporizadores prohibidos», y la regla real era usar primero lo
      orientado a eventos y el temporizador solo como último recurso.
  - Cuando el agente evaluó lenguajes, el usuario pidió sumar uno que faltaba y preguntó por qué
    no se elegía el que ganaba en la tabla. La respuesta tuvo que explicar el peso del criterio
    de agentes de IA frente al de recursos.
- **Aprendizaje:**
  - Pedir el ranking de criterios **antes** de las ADR evita discutir cada decisión desde cero.
  - Medir en el entorno real vale más que las cifras de referencia, y puede invertir una decisión.
  - Registrar cada regla con la fuerza exacta que le dio el usuario.
  - Ante una frase ambigua sobre disponibilidad, preguntar **de qué parte** se habla.

## Entrada 24 — Análisis de un proyecto anterior que se descontroló

- **Qué pasó:** el usuario pidió analizar la arquitectura de un proyecto suyo anterior para el
  mismo negocio. El agente identificó por qué se descontroló:
  - demasiadas ADR y documentación, sin las funciones centrales construidas;
  - abstracciones prematuras.

  Algunas ideas valían, como los scripts de despliegue y el endurecimiento del servidor. Se
  sumaron a las ADR **reescritas**, no copiadas. El agente también encontró datos sensibles
  publicados en ese repositorio y se lo avisó al usuario.
- **Aprendizaje:**
  - Un proyecto anterior sirve más como lista de errores que como fuente de código.
  - Al revisar material ajeno, buscar datos sensibles es parte del análisis.

## Entrada 25 — ADR en estado vigente

- **Qué pasó:** el usuario notó que las ADR estaban escritas como una evolución («se cambió»,
  «reemplaza a»), con decisiones que dependían de otras anteriores. Se reescribieron para que
  cada una diga solo la decisión vigente, de forma concisa, para que un agente la lea sin
  reconstruir la historia. Se fusionaron y borraron las que habían quedado superadas, y la regla
  se agregó a la constitución.
- **Aprendizaje:** la regla de «especificación en estado actual» (B-15) también aplica a las ADR.
  La historia queda en git, y una ADR que habla de su pasado le cuesta más contexto al agente.

## Entrada 26 — Las pruebas pasan a la arquitectura

- **Qué pasó:**
  - El usuario adelantó la estrategia de pruebas a la etapa de arquitectura.
  - El agente propuso porcentajes de cobertura distintos por capa. El usuario los cuestionó: si
    un camino de código no ocurre en la práctica, ¿para qué existe?
  - Quedó esta regla: las pruebas nacen de los requerimientos y los casos de uso, citan sus ID, y
    **el código que ninguna prueba ejercita se elimina**. La cobertura no es una meta, es un
    detector de código que no aporta valor.
- **Aprendizaje:**
  - Un porcentaje de cobertura sin razón lleva a pruebas que solo cubren líneas.
  - La pregunta útil no es cómo cubrir un camino, sino por qué existe.

## Entrada 27 — Refuerzo del análisis después de la arquitectura

- **Qué pasó:**
  - Antes de planificar, el agente cruzó las ADR con los requerimientos y los casos de uso.
  - Aparecieron 18 huecos: casi todos eran estados que el usuario va a ver y que la arquitectura
    introdujo. Por ejemplo:
    - errores de conexión;
    - sesión vencida;
    - versión nueva;
    - topes de gasto;
    - permisos de cámara.
  - También aparecieron contradicciones entre requerimientos, ADR y la aplicación aprobada, y
    requerimientos que no estaban en ningún caso de uso, aunque el índice decía que había
    cobertura completa.
  - El usuario aceptó todas las recomendaciones y pidió aplicar la misma limpieza de redacción
    evolutiva a los casos de uso, los requerimientos, la constitución y las guías de UX.
- **Aprendizaje:**
  - La arquitectura crea comportamiento visible para el usuario. Un cruce ADR ↔ casos de uso al
    cerrarla encuentra lo que el análisis no podía prever.
  - Una afirmación de cobertura en un índice hay que verificarla con un script, no creerla.

## Entrada 28 — La bitácora se atrasó

- **Qué pasó:** el usuario preguntó si la bitácora se estaba actualizando. No se actualizaba
  desde la entrada 20: habían pasado la construcción del frontend y toda la arquitectura. Las
  entradas 21 a 27 se escribieron después, a partir del historial de PR y de la conversación.
- **Aprendizaje:** la regla de «una entrada al cerrar cada paso» se pierde cuando el trabajo va
  rápido y en paralelo. Conviene escribir la entrada en cuanto pasa y subirla directo a la rama
  principal (entrada 29).

## Entrada 29 — La bitácora se actualiza sola

- **Qué pasó:** después de ponerla al día, el usuario pidió que la bitácora se actualice
  automáticamente con lo que el agente aprende del proceso.
- **Decisión de proceso:**
  - Registrar sin que se pida lo que al usuario le gusta, sus correcciones y sus
    arrepentimientos, con etiquetas fijas.
  - La bitácora y las lecciones se suben directo a `main`, sin PR ni aprobación.
  - Objetivo: que al final un agente analice el archivo y mejore el proceso del próximo proyecto.
  - La regla quedó en `proceso-sdd/README.md` y en el punto de entrada de los agentes.
- **Aprendizaje:** una regla de proceso que solo vive en una carpeta secundaria no la ve el agente
  que llega al repositorio. Tiene que estar en su punto de entrada.

## Entrada 30 — Preguntas con recomendación, aceptadas en bloque

- **Qué pasó:** el agente presentó las 18 preguntas del cruce ADR ↔ casos de uso en el chat, cada
  una con su recomendación y una marca que indicaba si cambiaba una pantalla aprobada. El usuario
  respondió «Aceptar todas» con un botón.
- **Le gustó:** las preguntas cortas, agrupadas por tema y con la recomendación ya escrita.
- **Corrección:** la bitácora no necesita PR: se sube directo a la rama principal.
- **Aprendizaje:** cuando cada pregunta trae una recomendación justificada y su impacto visible,
  el usuario puede decidir 18 puntos en una sola respuesta. Las preguntas que cambian pantallas
  quedan anotadas como diseños pendientes, sin bloquear la especificación.

## Entrada 31 — La bitácora es solo de escritura para los agentes

- **Qué pasó:** el usuario pidió que ningún agente lea la bitácora salvo que él lo pida. Es un
  dato en bruto que se va a procesar al terminar el proyecto para sacar un proceso optimizado.
- **Decisión de proceso:**
  - Los agentes no leen, buscan ni citan `proceso-sdd/`.
  - Solo el agente que habla con el usuario escribe ahí, agregando entradas al final.
  - Los subagentes no la tocan.
  - La regla está en el punto de entrada de los agentes y en un archivo de exclusión para que
    las búsquedas no la encuentren.
- **Corrección:** el agente había abierto un PR para la bitácora sin ver que la constitución ya
  decía que `proceso-sdd/` va directo a la rama principal.
- **Aprendizaje:**
  - Los datos crudos del proceso contaminan el contexto de los agentes que trabajan en el
    producto. Conviene separarlos desde el principio y procesarlos una sola vez, al final.
  - Antes de crear una regla nueva, buscar si ya existe.

## Entrada 32 — Detalles de implementación que al usuario le dan igual

- **Qué pasó:** el agente preguntó si el modo claro u oscuro se guardaba por usuario o por
  aparato. El usuario contestó que le daba igual, que se hiciera lo más fácil, y solo fijó que el
  modo se guarde.
- **Le gustó:** que el agente decida los detalles sin impacto para él, con el criterio de lo más
  simple.
- **Aprendizaje:** antes de preguntar, ver si la decisión cambia algo que el usuario note. Si no
  lo cambia, decidir por lo más simple y avisar en una línea.

## Entrada 33 — Plan de construcción de toda la aplicación

- **Qué pasó:** un agente planificador armó el plan de toda la aplicación: 43 tareas, cada una con
  una ficha (qué leer, de qué archivos es dueña, cuándo está lista), dueños únicos para cada cosa
  compartida, olas paralelas con un repaso al final de cada una, y las acciones del usuario como
  tareas explícitas. El agente recomendó limitar los PR abiertos a 4 por el ritmo de revisión.
- **Corrección:** el usuario dijo que no hay límite de revisión («puedo más de un millón»). El límite
  de paralelismo son solo las dependencias.
- **Decisión de proceso:** el servidor de pruebas se instala apenas estén las tareas de instalación;
  se acepta que convivan pantallas conectadas y con datos de prueba.
- **Aprendizaje:** no suponer que el usuario es el cuello de botella; preguntarle su capacidad real
  antes de recortar el paralelismo.

## Entrada 34 — Arranque de la construcción: diseños en paralelo con la base

- **Qué pasó:**
  - Con el plan mergeado, arrancaron en paralelo la primera tarea de la base y las cuatro de diseño.
  - Cada diseño se entregó como capturas de «actual» contra «con cambios» y videos, sin PR. El PR se abrió recién con la aprobación.
  - Al mirar las capturas, el agente principal encontró un problema que los diseñadores no marcaron: en una pantalla ya aprobada, una sección se aplastaba, y los avisos nuevos la escondían del todo.
  - Una librería elegida en una ADR resultó dada de baja en npm. El agente que instalaba las librerías la dejó afuera y lo consultó.
- **Le gustó:** aprobar cada diseño con capturas y recomendaciones numeradas, respondiendo con un botón.
- **Decisión de proceso:** en pantalla se usan palabras que entiende alguien sin formación técnica, aunque la especificación use el término técnico.
- **Corrección:** el usuario pidió que se le diga de forma explícita qué tiene que hacer él en GitHub: qué PR mergear y en qué orden, qué ramas borrar y qué opciones activar.
- **Aprendizaje:**
  - El agente que coordina tiene que mirar las capturas él mismo: los agentes de diseño revisan su cambio, no el contexto de la pantalla.
  - Antes de instalar una librería, verificar en el registro que siga mantenida, aunque una ADR ya la haya elegido.
  - Las acciones del usuario se listan juntas, ordenadas y con el lugar exacto donde se hacen.

## Entrada 35 — Despliegue automático: qué se endurece y cuándo

- **Decisión de proceso:** la rama `main` no se protege (PR obligatorio, pruebas requeridas, sin force push)
  hasta que exista el ambiente de producción. Mientras haya solo pruebas, el responsable prefiere no tener
  esa traba. La protección queda documentada como parte de crear producción.
- **Le gustó:** aprovechar la tarea que arma el despliegue automático (I3) para sumarle seguridad que antes
  no estaba pedida: ponerse al día al arrancar, copia de la base antes de cada cambio, confirmar la versión
  exacta, aviso de GitHub si falla, puerta del aviso más cerrada y la clave en un Environment.
- **Le gustó:** comparar con el despliegue del proyecto anterior para decidir. Lo pidió de forma explícita,
  aunque había pedido no volver a consultar ese repositorio: la regla vale salvo que lo pida él.
- **Corrección:** antes de cerrar I3 quiso rediscutir el despliegue tomando lo mejor del proyecto anterior,
  en vez de seguir el ADR tal cual. Descartó que el servidor consulte cada tanto: no quiere temporizadores.

## Entrada 36 — Pedidos para el agente del servidor

- **Corrección:** el pedido de instalación que se le pasó al agente del servidor suponía la organización por
  defecto de Caddy (agregar un `import` al Caddyfile principal). En la máquina real los sitios van en una
  carpeta propia y el Caddyfile principal no se toca. Lo detectó el agente del servidor, que leyó todo antes
  de correr. Antes de armar un pedido para una máquina real hay que preguntar sus convenciones (dónde van los
  sitios, qué archivos no se tocan, cómo están organizados los servicios), no suponerlas.
- **Le gustó (implícito):** que el pedido obligara a frenar y avisar ante cualquier duda en lugar de
  improvisar.

## Entrada 37 — El despliegue como base para los próximos proyectos

- **Decisión de proceso:** la carpeta `deploy/` y su documentación tienen que servir de base para desplegar
  cualquier proyecto futuro en el mismo servidor: el responsable quiere poder decirle a un agente «basate en
  `deploy/`» y no repetir los problemas de esta primera instalación (convenciones de la máquina no
  preguntadas, verificación contra la dirección equivocada, instalar antes de que exista la imagen, cambios
  de solo documentación que reinstalan).
- **Corrección:** quiere que un cambio de solo documentación no corra las pruebas pesadas, no arme imagen y no
  reinicie el servidor. La primera respuesta defendía instalar en cada commit; él tenía razón.
- **Corrección:** se le pasó un número de commit completo armado a partir del corto, que era incorrecto. Un
  identificador se copia de la fuente, nunca se completa a mano.

## Entrada 38 — El ambiente de pruebas reproduce el flujo real

- **Corrección:** para el acceso con Google recomendé publicar la app en vez de dejarla en «Testing», para no
  cargar cada correo dos veces. El dueño prefirió «Testing» con cada usuario cargado a mano, porque si no, en
  pruebas no se prueba el flujo real. Lección: en un ambiente de pruebas, no proponer atajos que cambien el
  flujo que va a vivir el usuario, aunque ahorren trabajo.
- **Corrección:** en la lista de desventajas puse un aviso de «app no verificada» que no aplica cuando la app
  pide solo el correo; el dueño reaccionó a ese aviso. Lección: no listar efectos de un servicio externo sin
  estar seguro de que aplican al caso; si hay duda, decirla.
- **Le gustó:** la primera actualización automática del servidor después de un merge, sin entrar a la máquina.

## Entrada 39 — Corrige la entrada 38: pruebas idéntico a producción

- **Corrección:** la entrada 38 entendió al revés. El dueño **no** quiere cargar usuarios de prueba a mano en
  Google; quiere la app publicada, para que el ambiente de pruebas funcione idéntico a producción (el acceso lo
  decide solo la lista de correos de la app). Mi recomendación original (publicar) era la correcta; lo que lo
  frenó fue el aviso de «app no verificada» que yo había puesto por error. Lección: un ambiente de pruebas se
  configura igual que producción; y ante un mensaje ambiguo («voy a configurar… porque sino no estoy
  probando»), confirmar la lectura antes de actuar y anotar.

## Entrada 40 — Roles y permisos: el sistema no impone reglas de negocio sobre los permisos

- **Decisión de proceso:** el dueño amplía el MVP con roles y permisos y con el registro de quién hizo qué. Pide
  que el código quede separado para reusarlo en otros proyectos y fácil de leer para un agente.
- **Corrección:** yo había dejado un rol Dueño fijo y roles armados de entrada; quiere roles creados desde una
  pantalla y solo los permisos fijos en el código. Después definió él los roles por defecto (Encargado, Gerente,
  Administrador y SuperAdministrador, este último ni editable ni borrable).
- **Corrección:** propuse reglas fijas del sistema («nadie da un permiso que no tiene», «solo un
  SuperAdministrador da ese rol»). Respondió que esas reglas no las define el sistema sino el SuperAdministrador,
  dando o quitando permisos desde la pantalla. Lección: en control de acceso, preferir que la política sea
  configurable mediante permisos antes que reglas duras en el código; si hay un riesgo, ofrecerlo como permiso
  aparte que el SuperAdministrador decide a quién dar.
- **Le gustó:** las recomendaciones de varios roles por persona y de que solo la cuenta del dueño quede como
  SuperAdministrador al actualizar.

## Entrada 41 — Roles: cada acción la decide solo el permiso

- **Corrección:** el dueño simplificó: nada de roles por defecto salvo SuperAdministrador (todo, ni editable ni
  borrable); nadie puede cambiarse sus propios roles. Y aclaró que cualquier acción, también las de la pantalla
  Roles, la hace quien tenga un rol con ese permiso, sea o no SuperAdministrador. Lección: no tratar al
  administrador como caso especial en las acciones; un solo mecanismo (rol → permisos) para todo, y diseñar
  solo la parte que pidió (auditoría queda para después).

## Entrada 42 — Roles: los riesgos se cierran con permisos, no con reglas

- **Corrección:** ante los huecos que marqué (escalar permisos editando un rol propio, quedarse sin
  SuperAdministrador), el dueño los resolvió con permisos: «editar roles» solo vale para roles que uno no tiene,
  y «Dar o quitar el rol SuperAdministrador» es un permiso aparte. La pérdida de una cuenta se cubre con dos
  SuperAdministradores, no con un comando de emergencia. Lección: proponer primero la solución como permiso
  configurable; una regla dura solo si no hay forma de expresarlo con permisos.
- **Corrección:** el aviso de cambios sensibles es parte del módulo de auditoría que ya había pedido; no
  adelantar pedazos de una funcionalidad pendiente dentro de otra.
- **Le gustó:** que cada permiso declare de cuáles depende y se marquen solos.
- **Le gustó:** que le marque los huecos del diseño cuando lo pide («¿le ves alguna falacia?»).

## Entrada 43 — Roles: SuperAdministrador mínimo y Administrador

- **Corrección (cambio de opinión del dueño):** el SuperAdministrador ya no puede hacer todo; tiene solo lo
  mínimo para arrancar: dar y quitar los roles Administrador y SuperAdministrador y editar el rol Administrador.
  El Administrador administra el sistema (Administración, Roles y asignar los roles comunes) pero no da roles
  Administrador ni SuperAdministrador. Al instalar, la única cuenta tiene los dos. Nadie se quita su propio
  SuperAdministrador y solo un SuperAdministrador se lo quita a otro. Lección: separar «quien da el poder» de
  «quien usa el sistema», y el poder del dueño en el negocio sale de roles comunes, no del rol fijo.
- **Le gustó:** comparar con la implementación de ferrebress y tomar cuatro ideas (permisos declarados por cada
  parte, aviso de edición simultánea, topes, «Sin permiso» dice quién lo da) sin traer sus reglas fijas.
- **Decisión de proceso:** el dueño pidió consultar ferrebress en esta ocasión; fuera de eso sigue sin consultarse.

## Entrada 44 — Roles: recuperación por el archivo de configuración y Administradores acotados

- **Corrección:** propuse un comando de emergencia en el VPS para recuperar el SuperAdministrador; el dueño
  prefirió una línea en el archivo de configuración del servidor más un reinicio, que es como ya se cargan los
  demás datos sensibles. Lección: reusar el mecanismo de operación que ya existe antes de inventar uno nuevo.
- **Le gustó:** pedir otra vez la huella o el ingreso con Google para los cambios de poder.
- **Decisión de proceso:** su regla «un Administrador no le asigna roles a otro» se expresó como permiso, y se
  sumó «darse roles a uno mismo» como permiso aparte que decide el SuperAdministrador. Cuando una regla del
  dueño cierra solo parte de un riesgo, decirle qué parte queda abierta y ofrecer el complemento como permiso.

## Entrada 45 — El SuperAdministrador fijo es CONTACT_EMAIL

- **Decisión de proceso:** el dueño eligió usar el correo de contacto ya cargado (`CONTACT_EMAIL`) como
  SuperAdministrador asegurado en cada arranque, sin quitarle el rol a nadie, en vez de una variable nueva.
  Aceptó las contras (es público en Privacidad, tiene que ser una cuenta con la que entra). Prefiere reusar un
  dato que ya existe antes que sumar configuración.
- **Corrección:** mi primera versión de la recuperación (quitar el rol a todos los demás y después borrar la
  línea) tenía una contra que no se entendió; con un ejemplo concreto quedó clara. Lección: explicar las
  desventajas con un caso paso a paso desde el principio.

## Entrada 46 — PRs mergeados con la revisión en rojo

- **Arrepentimiento (mío):** el arreglo del deploy (#189) se mergeó con la revisión de GitHub en rojo: una prueba
  del instalador solo pasaba como root y el agente la corrió como root. `main` quedó en rojo y el deploy dejó de
  correr sin que nadie lo notara hasta revisar. Además, dos PRs en paralelo usaron el mismo número de requisito
  (RNF-29) y se mergearon antes de renumerar.
- **Lección:** en la lista ordenada de acciones del dueño, poner junto a cada PR si su revisión de GitHub está en
  verde, y no ofrecerlo para mergear hasta que lo esté. Los agentes en paralelo que agregan requisitos tienen que
  reservar números distintos desde el brief. Las pruebas de scripts se corren también sin root, como en GitHub.

## Entrada 47 — Límite aceptado del ingreso

- **Decisión de proceso:** el dueño aceptó que una compu con lector de huella propio pueda funcionar como
  celular (sesión de 30 días con huella diaria y aprobar QR), porque no hay forma confiable de distinguirla y
  igual hace falta la cuenta autorizada y la huella. Aceptó un riesgo chico y bien explicado sin pedir más trabajo.

## Entrada 48 — Proceso propio para las ampliaciones

- **Decisión de proceso:** el dueño separó dos procesos. El largo (análisis, casos de uso, UI/UX, diseño de UI,
  planificación, frontend, arquitectura, planificación, construcción) es para un proyecto que empieza. Cada
  ampliación sobre la aplicación ya construida sigue uno corto: análisis → diseño → planificación →
  construcción → auditoría de seguridad. Va a pedir varias ampliaciones más después de roles y permisos.
- **Corrección:** el agente propuso empezar a construir roles sin un plan aprobado. El dueño le recordó que
  antes de construir va la planificación con tareas, como en el resto de la aplicación, y que la auditoría de
  seguridad cierra cada ampliación.

## Entrada 49 — Camino manual para todo lo que usa IA

- **Le gustó:** juntar las fotos para elegir la IA con el uso, cargando a mano mientras no hay proveedor, en vez
  de pedirle 20 fotos y una planilla de respuestas que no tenía.
- **Decisión de proceso:** a partir de eso pidió una regla inamovible (RNF-31, SI): toda función con IA tiene un
  camino manual para cuando la IA no está configurada o falla, y ninguna función nueva con IA se aprueba sin él.

## Entrada 50 — La auditoría de seguridad de Roles y el correo propio para los roles fijos

- **Le gustó:** que la auditoría la hicieran tres agentes que no construyeron Roles, uno por área, con cada
  hallazgo reproducido y una propuesta por hallazgo: corregir en una tarea propia o aceptar con su motivo.
  Aprobó las seis tareas de corrección tal como se propusieron.
- **Corrección:** el agente recomendó seguir usando un solo correo para el contacto de Privacidad y para los roles
  fijos, escrito dos veces al instalar y con aviso al celular. El dueño eligió la alternativa más segura, dos
  correos separados: el que recibe los roles fijos no se muestra en ningún lado.
- **Decisión de proceso:** nadie da más permisos de los que tiene (SuperAdministrador no tiene ese límite).

## Entrada 51 — Administración administra todo

- **Decisión de proceso:** desde Administración se tiene que poder administrar toda la aplicación, salvo que eso abra
  un hueco de seguridad. Por eso se elimina la regla «los secretos nunca se cargan desde una pantalla de
  Ferrebress»: los secretos que usa la aplicación se cargan desde Administración, con resguardos (no se vuelven a
  mostrar, quedan fuera de la base y de las copias, piden permiso exclusivo con confirmación y avisan al teléfono).
- **Decisión de proceso:** todo número que afecta a la aplicación se configura desde Administración, incluidos
  horarios y frecuencias, que son datos de la aplicación. Los números de seguridad tienen límites fijos en el código.
- **Corrección:** el agente había propuesto cantidades y horarios fijos para las copias de seguridad; el dueño pidió
  que se configuren desde Administración.
- **Le gustó:** que se analice el espacio antes de decidir qué va en las copias, en vez de meter todo.
- **Decisión de proceso:** el dueño delegó en el agente el orden de las ampliaciones («ponela en el orden que más te
  guste»).

## Entrada 52 — Las copias son solo de la base
- **Corrección:** el agente había diseñado copias con las fotos y las planillas, para no perderlas al restaurar. El
  dueño las sacó: se pueden volver a sacar o volver a pedir a los proveedores. Lo que no se recupera son los datos
  propios de la ferretería (ventas, pedidos, roles y demás datos operativos), así que la copia es solo la base.
- **Decisión de proceso:** el dueño pidió que, salvo el cifrado (que queda para después del MVP), las copias sigan las
  buenas prácticas de las empresas grandes que dependen de su software para operar y tienen obligaciones legales.
- **Le gustó:** que el análisis de espacio mostrara que las fotos eran casi todo el peso; eso le permitió decidir qué
  vale la pena guardar.

## Entrada 53 — Dónde vive cada secreto
- **Corrección:** el agente repartió la configuración en tres grupos sin decir dónde se guarda cada uno; el dueño lo
  pidió. Toda propuesta de reparto tiene que decir el lugar físico de cada parte, quién la escribe y si entra en las
  copias.
- **Decisión de proceso:** el dueño fue preguntando paso a paso (para qué se guardan los secretos, dónde, por qué no
  en el `.env`, qué hay hoy) hasta entender el diseño antes de aprobarlo. Las explicaciones con una tabla corta le
  sirvieron.

## Entrada 54 — ntfy es para el despliegue, los avisos son para los administradores
- **Corrección:** el agente había ido sumando avisos de la aplicación al teléfono del dueño por el tema de ntfy del
  despliegue. El dueño aclaró que ntfy estaba pensado solo para comunicar GitHub con la VPS, y que los avisos de
  seguridad y de operación de la aplicación le corresponden a quien administra (por permiso), no al dueño de la
  máquina.
- **Arrepentimiento:** no se frenó antes a preguntar para qué se usaba ntfy; el uso se extendió de a poco, una tarea
  a la vez, sin que nadie lo decidiera de una.

## Entrada 55 — Las copias siguen el horario de atención, y lo decide el administrador
- **Corrección:** el agente había propuesto copias de madrugada; el dueño señaló que la ferretería atiende de 9 a 17
  y que los datos solo cambian en ese horario, así que copiar fuera de esa franja no tiene sentido.
- **Corrección:** el agente volvió a proponer un horario fijo para aprobar; el dueño recordó que eso lo decide el
  administrador desde Administración. Toda propuesta de horario o frecuencia se presenta como valor inicial de un
  ajuste, no como una decisión del dueño.

## Entrada 56 — La auditoría entra al MVP
- **Decisión de proceso:** el dueño preguntó qué había pasado con «quién hizo qué». Estaba fuera del MVP y nunca
  se le había vuelto a mostrar. Ahora toda acción queda registrada con quién, qué, cuándo, dónde y por qué (el
  permiso y el rol que la habilitaron). Es la ampliación 2, después de las copias, y absorbe el registro suelto
  que se proponía para las copias.
- **Arrepentimiento:** algo que la visión nombraba como importante quedó en «fuera del MVP» sin que el agente lo
  volviera a traer cuando se diseñaban funciones que lo necesitaban (roles, copias, secretos).

## Entrada 57 — Los módulos se piensan para el próximo proyecto
- **Decisión de proceso:** el dueño pidió que la auditoría se diseñe como módulo aparte, igual que roles, para que
  en un proyecto nuevo pueda decirle al agente «basate en este proyecto». Lo mismo para una ampliación nueva, la de
  menor prioridad: una pantalla para crear, editar y borrar diagramas BPMN de los procesos del negocio, con
  elementos estándar.
- **Le gustó:** el módulo de roles con su README escrito para el agente de otro proyecto; lo toma como modelo.
- **Decisión de proceso:** los avisos de la aplicación van por permiso, arriba de la pantalla de Administración que
  corresponde, y se van solos; el dueño aprobó la propuesta genérica en vez de una solución para un solo caso.

## Entrada 58 — El orden de las ampliaciones es prioridad, no secuencia
- **Corrección:** el agente presentó la lista de ampliaciones como un orden de ejecución. El dueño aclaró que es
  una prioridad: cualquier ampliación se puede empezar cuando haya capacidad libre, siempre que no tenga
  dependencias, no cause retrabajo y no se superponga con otra tarea en curso.

## Entrada 59 — Pedir aprobación solo de lo que cambia el sistema
- **Corrección:** el agente le pidió al dueño aprobar puntos que no cambian el sistema: un paso que el dueño hace a
  mano, cuándo pasar a producción, cosas ya decididas o valores iniciales que el administrador cambia. El dueño
  preguntó dos veces para qué tenía que aprobarlos. Antes de presentar una lista de puntos abiertos, el agente la
  filtra: queda solo lo que cambia qué se construye o cómo, y cada punto dice qué cambia en el sistema según la
  respuesta.
- **Le gustó:** repasar los puntos de a uno, con su justificación, en vez de aprobar una lista larga de una vez.

## Entrada 60 — El dueño recorta lo que no necesita todavía
- **Corrección:** de las prácticas de empresa grande que propuso el agente para las copias, el dueño rechazó la
  lista de borrados que se vuelve a aplicar al restaurar («cuando se tenga ese problema se verá») y las copias
  locales en el servidor; aprobó la prueba de restauración automática. Las buenas prácticas se proponen una por una,
  con lo que cuesta construirlas, y el dueño elige cuáles valen la pena ahora.
- **Corrección:** al rechazar una función, el agente revisa qué textos ya aprobados la prometían (Privacidad
  prometía volver a borrar al restaurar) y los vuelve a presentar.

## Entrada 61 — Auditoría, anomalías y avisos: para qué sirve cada uno
- **Decisión de proceso:** el dueño definió los tres mecanismos.
  - **Auditoría:** qué hizo cada usuario; solo acciones, nunca lo que consultó o vio, con sus intentos fallidos del
    flujo normal.
  - **Anomalías:** reporte automático de incidencias, errores del sistema y ataques; lo que no debería haber pasado.
  - **Avisos por permiso:** lo puramente informativo.
- **Corrección:** el agente había diseñado la auditoría registrando cada fila que cambia en la base, también lo que
  hace el sistema solo. El dueño la quiere como la historia de lo que hace cada persona: una entrada por acción, y una
  importación es una sola acción.
- **Decisión de proceso:** cada módulo transversal (roles, auditoría, anomalías, BPMN, teclado) se diseña aparte y
  reutilizable, para que un proyecto nuevo pueda copiarlo.

## Entrada 62 — Separar en módulos también lo que ya está hecho
- **Decisión de proceso:** el dueño pidió revisar el código ya construido para encontrar partes que convenga separar en
  módulos reutilizables, no solo diseñar así las ampliaciones nuevas. Se analizan cuatro ya: ingreso y sesiones,
  protección de los pedidos al servidor, kit de pantallas y avisos por permiso. Otras partes (números, sugerencias a
  GitHub, tareas del día, fotos y archivos, avisos en vivo) se separan cuando una ampliación las toque, para no hacer
  el trabajo dos veces.
- **Le gustó:** decidir uno por uno con la recomendación primero; aprobó las 20 de anomalías y BPMN tal como venían
  recomendadas.

## Entrada 63 — Una prueba a mano tiene que justificarse y dejar rastro
- **Corrección:** antes de hacer la prueba con Google, el dueño preguntó para qué la quería. El agente le había pasado
  los pasos sin explicar qué se ganaba con esos 20 minutos ni cuál era la alternativa. Con la explicación (dos puntos de
  seguridad sin documentar por Google, y retrabajo si fallaban), aceptó hacerla.
- **Le gustó:** que le explicaran qué hace cada paso mientras lo hacía, y que se lo guiara de a un paso por captura.
- **Decisión de proceso:** lo que le cuesta tiempo al dueño queda documentado en el repositorio, no solo en un PR,
  para que otros agentes lo encuentren y no se lo vuelvan a pedir.

## Entrada 64 — Más agentes en paralelo, y revisar las capturas antes de mostrarlas

- **Pedido del dueño:** «podes ejecutar mas agentes en paralelo para desarrollar mas rapido lo que falta sin que se
  superpongan ni se pisen?». El agente pasó de seis a once agentes a la vez. A cada uno le dio sus archivos y le dijo
  quién más trabajaba cerca. Explicó qué tarjetas quedaban afuera y por qué: tocaban los mismos archivos o el plan pide
  que no haya otros PR abiertos.
- **Corrección propia:** antes de mostrar las capturas de D7, el agente las miró y encontró una pestaña que se salía de
  la tarjeta. La hizo corregir antes de pedir la aprobación.
- **Le gustó:** aprobó el diseño de las claves de servicios tal como se mostró («Apruebo las claves»).
- **Decisión de proceso:** el agente mira cada captura antes de mandarla al dueño. Las carpetas de trabajo de los PR
  mergeados se borran para que el disco no falle las pruebas de copias.

## Entrada 65 — Preproducción, en vez de elegir entre dos males

- **Decisión del dueño:** el agente le preguntó si una copia de producción se podía restaurar en el servidor de pruebas.
  En vez de elegir entre las dos opciones, el dueño propuso una tercera: «creamos un ambiente de preproduccion que sirva
  para hacer la prueba sin mezclar los datos con testing». Eligió ponerlo en el servidor de producción, como una
  instalación aparte, para que los datos reales sigan en una sola máquina.
- **Decisión de proceso:** una pregunta del agente puede abrir una ampliación nueva. Esa ampliación sigue el proceso de
  la Constitución 2.4 (análisis, diseño, plan, construcción y auditoría de seguridad), aunque haya nacido de un detalle.

## Entrada 66 — Permisos nuevos que se ven en Roles

- **Le gustó:** aprobó el grupo «Procesos» en la pantalla Roles al verlo en capturas («Apruebo Procesos»).
- **Corrección:** un agente abrió un PR que cambiaba Roles sin parar a pedir aprobación: sumar permisos al catálogo
  cambia esa pantalla sola. Desde ahora, declarar permisos nuevos cuenta como cambio visible.
- **Decisión de proceso:** los agentes no usan `git stash`, porque se comparte entre las carpetas de trabajo y uno se
  llevó por error lo guardado por otros.

## Entrada 67 — Restaurar no devuelve a quien se sacó

- **Decisión del dueño:** ante el hallazgo de seguridad de que restaurar una copia vieja devolvía cuentas sacadas
  después, eligió que sigan sacadas («Siguen sacadas»), aunque deshacer un borrado por error pase a ser a mano.
- **Decisión de proceso:** la auditoría de seguridad se hace con revisores que no ven lo que encontró el otro; el
  segundo confirmó los hallazgos del primero y sumó cuatro.

## Entrada 68 — El proyecto de los pedidos pasa a Claves

- **Decisión del dueño:** ante el hallazgo de la auditoría de las claves de que cualquiera con «Parámetros» podía
  cambiar adónde manda el token los pedidos de lectores, eligió pasar ese dato a «Claves de servicios», junto al token,
  con el mismo permiso, la confirmación, la prueba y el aviso («Pasarlo a Claves»).
- **Le gustó:** aprobó de a una, y sin pedir cambios, Anomalías por permiso, Procesos, Actividad y los dos cambios de
  Claves que salieron de la auditoría.

## Entrada 69 — La franja de preproducción, también antes de entrar

- **Decisión del dueño:** había aprobado que la franja se viera solo con sesión. La auditoría de seguridad mostró que
  eso contradecía su propio requisito («todas sus pantallas»), y eligió mostrarla también en la pantalla de entrada
  («Mostrarla al entrar»).
- **Decisión de proceso:** una prueba salteada para que los chequeos den verde no se acepta, aunque el agente explique
  por qué: se busca la causa y se repone antes de ofrecer el PR.

## Entrada 70 — Las pruebas completas, solo en GitHub

- **Decisión de proceso:** el dueño pidió varias veces lanzar más agentes. Con ocho a la vez, la máquina ya tenía ocho
  veces más trabajo que procesadores, y las pruebas empezaban a fallar por lentitud. En lugar de sumar agentes,
  aprobó que las pruebas completas corran solo en GitHub («si, dejalas solo en GitHub»); en la máquina quedan la
  revisión del código y las pruebas de lo que cambió. Un PR se sigue ofreciendo solo con todo en verde.

## Entrada 71 — Riesgos bajos aceptados, uno por uno

- **Decisión del dueño:** aceptó de forma explícita dos riesgos bajos de las auditorías: que otro usuario del servidor
  vea un instante lo que se escribe en una orden, y que quien puede cambiar un diagrama pueda empujar afuera sus
  versiones viejas. En los dos pidió primero la explicación simple, la recomendación y la alternativa.
- **Decisión de proceso:** ocho agentes a la vez agotaron el límite de uso de cinco horas y quedaron parados hasta que
  se renovó. No se perdió trabajo, porque cada uno guarda en su propia carpeta. Los PR que dependen entre sí se abren
  en fila, cada uno sobre el anterior, para no rehacer las capturas de prueba.
- **Decisión de proceso:** una respuesta que nombra otra cosa («Apruebo Procesos» cuando se preguntaba por Actividad)
  no se toma como aprobación: se vuelve a preguntar.

## Entrada 72 — Lo probado contra un servicio simulado no está probado

- **Corrección:** el dueño avisó que la ventana «Confirmá que sos vos» volvía a aparecer aunque confirmara con Google.
  La confirmación en la computadora dependía de un dato que Google no manda, y había pasado todas las pruebas y una
  auditoría porque el Google de las pruebas era inventado y sí lo mandaba.
- **Decisión del dueño:** la computadora confirma con la huella del celular («si, con la huella del celular»).
- **Decisión de proceso:** lo que se prueba solo contra un servicio simulado queda en una lista, y cada punto se prueba
  una vez a mano contra el servicio real antes de darlo por hecho. Antes de apoyarse en un dato de un servicio ajeno se
  lee su documentación y se cita.
- **Decisión de proceso:** dos PR en verde por separado rompieron `main` al juntarse, sin chocar en ningún archivo.
  Antes de ofrecer varios para mergear seguidos, se prueban juntos.

## Entrada 73 — Entrar es escanear y poner la huella, nada más

- **Corrección:** crear un rol común pedía confirmar quién era. El dueño lo marcó: «¿no se supone que solo pide
  autorización para aquellos permisos críticos?». El requisito ya lo decía y el código no lo cumplía; ninguna prueba
  recorría una instalación nueva con una sola cuenta.
- **Corrección:** el QR de la computadora solo lo entendía el lector de Ferrebress, y el dueño lo leyó con la cámara
  común, como cualquier QR. Quiere escanear una vez, poner la huella y entrar.
- **Decisión del dueño:** «una huella loguea si el gmail asociado a esa huella fue autorizado en la app, nada más». No
  quiso que otra huella apruebe las nuevas ni preguntas extra al entrar, sabiendo los riesgos.
- **Le gustó:** la confirmación de los cambios críticos con la huella del celular; la aprobó a la primera.

## Entrada 74 — Mirar primero lo que el dueño ya había resuelto

- **Le gustó:** entrar en la computadora con la cámara y la huella, probado en su celular: «buenísimo, funcionó». Pidió
  que con la misma huella entre también el celular.
- **Corrección:** el agente comparó los atajos con los de Word, que usan Ctrl. «Es una aplicación web, el ctrl ya tiene
  los atajos del browser, pensá bien antes de recomendar».
- **Corrección:** el dueño mandó mirar el teclado de sus dos proyectos anteriores. Resolvían mejor varias cosas, y dos
  respuestas de ese mismo día se dieron vuelta: vuelven los dos focos, y Tab llega también a los botones.
- **Decisión del dueño:** la base es el teclado de ferrebress; va en módulos propios, para otras aplicaciones.
- **Decisión de proceso:** antes de analizar algo que el dueño ya construyó en otro proyecto, preguntarle si quiere que
  se mire. Antes de recomendar una tecla o un servicio ajeno, leer qué documenta quien lo hace.
- **Decisión de proceso:** «ya podés probar» se dice solo después de ver que el servidor informa esa versión.

## Entrada 75 — Tres ampliaciones nuevas y una auditoría que frenó a tiempo

- **Le gustó:** el diseño del teclado («me gustó mucho cómo quedó, apruebo todo») y pidió no generar todas las capturas
  cuando las principales alcanzan.
- **Decisión del dueño:** quiere probar todo junto al final, no en cada paso.
- **Decisión del dueño:** tres ampliaciones: ver las planillas dentro de Ferrebress, vender sin internet (solo el
  mostrador, por etapas) y recibos de sueldo que la aplicación calcula y el contador verifica.
- **Decisión de proceso, del dueño:** cuando ya existe algo parecido en otro proyecto suyo, primero un análisis propio e
  independiente y después la comparación, para no heredar complejidad que no hace falta.
- **Corrección:** el agente siguió pidiendo mergear un PR ya mergeado («no hay 397»). El estado se mira antes de
  listar acciones.
- **Decisión de proceso:** un PR en verde no alcanza si toca seguridad, dinero o copias: lo ataca antes otro agente. Así
  se frenaron copias que se repetían sin fin, una venta a nombre de otro y un atajo que cobraba al apretar dos veces.
- **Arrepentimiento del agente:** pasó como listo un PR con atajos antes de su revisión de seguridad, y recomendó guardar
  ventas en la compu antes de que alguien intentara abusarlo. Tuvo que desdecirse las dos veces.

## Entrada 76 — Revisar antes de mergear, y gastar menos

- **Las revisiones antes de mergear encontraron fallas de plata:** deudas de clientes mal calculadas, un producto escaneado con el celular que podía sumarse dos veces y precios de listas `.csv` leídos mal. Las encontraron agentes que no habían escrito ese código.
- **Un error del agente:** subió al repositorio público datos del negocio que el responsable había contado en la charla. Se reescribió la rama, se pidió a GitHub que borrara lo viejo y quedó una regla: al repositorio van solo reglas generales.
- **Otro error del agente:** dio como medido que una pantalla tardaba dos minutos, con la máquina saturada. Eran unos diez segundos. Una medición hecha con la máquina cargada no se cuenta como dato.
- **Al responsable le sirvió** contestar con un toque, una decisión por vez, con la recomendación y sus desventajas, y recibir la menor cantidad posible de merges, ya probados juntos.
- **El responsable notó que se gastaban muchos tokens** y preguntó cómo ahorrar. Hubo hasta siete agentes a la vez, con conversaciones muy largas y revisiones repetidas. Aceptó: dos o tres agentes, cambiarlos por nuevos al terminar cada tarea, segunda revisión solo para plata, permisos y datos privados, avisos por tandas, un modelo más económico para lo sencillo, y anotar las fallas rarísimas para decidirlas antes de producción.
- **Pidió no recibir más capturas de pantalla.** Los cambios visibles se le cuentan en palabras.

## Entrada 77 — Tandas, GitHub caído y un traspaso por escrito

- **Directo a main, unos minutos.** El responsable lo pidió para revisar menos y lo deshizo enseguida: los chequeos le importan más. Quedó que el agente mergea cada pull request cuando todo está en verde.
- **Demasiados agentes sobre lo mismo.** Con siete u ocho a la vez se pisaban los archivos y se llegó al límite de uso. Regla nueva: lo que toca los mismos archivos va uno después del otro, y cada tarea lleva un agente nuevo que sabe solo de su parte.
- **Un solo agente también era poco.** Después de comparar qué archivos toca cada cambio, se pudieron hacer varios a la vez sin choques. Pidió velocidad antes que ahorro.
- **Tandas.** Le molestó que cada cambio chico esperara la prueba general. Ahora se juntan tres o cuatro y se prueban una vez. Al juntarlos aparecieron fallas que ninguno tenía por separado.
- **GitHub dejó de correr los chequeos** casi un día. Se armó la misma prueba en otras máquinas y un comando para construir la versión en el servidor. Cuando volvió, pidió volver a lo de antes; lo otro quedó de respaldo.
- **Dejar pasar una prueba que falla al azar salió caro:** frenó un despliegue a la hora. Las siguientes se arreglaron en su causa. La mayoría tocaba botones todavía en movimiento: los recorridos van ahora sin animaciones.
- **Las pruebas a mano del responsable encontraron fallas que las automáticas no veían:** las fotos no se guardaban por la protección del propio sitio. El sitio de prueba no la tenía; ahora sí. Por lo mismo, los reportes salían sin captura.
- **Las revisiones cruzadas valieron la pena.** Encontraron un cobro que se podía confirmar sin querer, un cliente que caía en la venta siguiente y un reintento que podía cobrar dos veces. Nada de eso llegó al servidor.
- **Lo que le gustó:** saber el porcentaje de avance y qué falta cada vez que algo termina, y que le digan cuándo conviene esperar.
- **Corrección de fondo:** el permiso es la unidad, un rol agrupa permisos y una persona suma roles. El agente había mezclado roles con personas al preguntarle.
- **Traspaso.** Antes de borrar la conversación, lo pendiente, sus criterios y el mensaje para empezar la nueva quedaron en un documento privado, fuera del repositorio.

## Entrada 78 — Muchos pedidos sueltos mientras se trabaja

- **Pide mientras prueba.** En una tarde mandó unos veinte retoques con captura, uno por mensaje. Le sirve que cada uno se anote enseguida y se sume a la tanda siguiente, sin frenar la que está por publicarse.
- **Recordó usar subagentes en paralelo** para lo que no depende entre sí. Con cinco a la vez la máquina quedó saturada y las pruebas tardaban el doble: el tope de cuatro sigue valiendo.
- **Un error que no se pudo reproducir.** Mandó capturas en orden y aclaró que las animaciones tienen que estar prendidas. Ayudó más que la descripción, que había cambiado dos veces.
- **Una muestra antes de construir** funcionó: preguntó cómo mejorar una pantalla, vio cinco capturas reales y la aprobó en dos palabras.
- **Reglas que aparecen por repetición:** lo que parece un botón tiene que serlo; un producto no desaparece al guardar, porque hay que poder comprobar y corregir; toda foto ofrece la cámara de la computadora y la del celular.
- **Cambió dos reglas fijas** (los porcentajes redondos y no mandar fotos a planes que entrenen con ellas) después de ver las desventajas.
- **La prueba general encontró fallas reales** en la tanda: un nombre largo que no entraba y una prueba que fallaba por letras puestas al azar en el nombre de un archivo.

## Entrada 79 — La IA que lee el cuaderno, de la muestra al uso real

- **Su primera prueba con una hoja real anduvo**, y el pedido siguiente salió del uso: unos segundos sin nada en pantalla parecen una falla. Quiere ver lo que se va leyendo, no una barra inventada.
- **Preguntó hasta llegar al fondo.** «¿Para qué sirve que yo elija eso?», «¿no lo puede deducir sola?», «¿y si me equivoco?»: en cuatro preguntas quedó claro que un selector protegía solo a quien no se equivocaba. El agente lo había construido sin hacerse esa pregunta.
- **Regla que dejó:** «sacá lo que sea inútil, y las advertencias inútiles también». Una opción o un aviso que no ayuda a decidir o a actuar, no va.
- **No mostrar lo que no se usa:** con un proveedor elegido, el otro no tiene por qué estar a la vista.
- **Mide los botones con la vista:** lo que se aprieta tiene que verse, el principal lleva el color principal, y lo relacionado va junto. Aprobó el rediseño de una pantalla con tres capturas.
- **Las palabras importan.** «Vas a ver la clave» quiso decir «el renglón de la clave», y se alarmó con razón. Con las claves hay que ser literal.
- **La revisión de otro agente encontró lo que las pruebas del autor no:** productos parecidos elegidos mal, un gasto anotado en cero y ventas que podían perderse entre dos hojas. La tabla de pruebas la había escrito el mismo que hizo la función.
- **Lo que costó tiempo:** pruebas que dependían de la velocidad de la máquina frenaron tres veces la publicación. Dos explicaciones del agente sobre una de ellas eran falsas: reproducir la falla antes de arreglarla habría ahorrado una vuelta.

## Entrada 80 — Una tanda grande con varios agentes a la vez

- **Lo que pidió el dueño probando:** el IVA a la vista y configurable, los descuentos en cadena tal como los escribe («10+5+3»), otro orden del menú, que la compu pregunte con qué cámara, y reemplazar un precio a mano como en la barra de direcciones de un navegador. Casi todo salió de usar la aplicación, no de leer la especificación.
- **Correcciones del dueño:** una pantalla puede tener más de un botón principal; las copias de seguridad «no son parámetros» y van en su propia pestaña; restaurar es solo del SuperAdministrador.
- **Lo que le sirvió:** una pregunta por vez con recomendación. «Construir así» y «Preguntarlo una vez» alcanzaron para diseños enteros.
- **Lo que salió mal en el proceso:** un agente subió, sin darse cuenta, versiones viejas de archivos que otro ya había cambiado, y borró pruebas y documentación. Se vio recién al mirar la diferencia después de unir. Desde entonces se les pide revisar qué archivos suben, y al unir se compara contra lo que ya estaba.
- **Lo que salió bien:** la revisión de otro agente encontró fallas en los puntos donde se juntaban dos trabajos, no dentro de cada uno: el remito nuevo con el proveedor del anterior, el precio de antes del descuento que se perdía, dos registros con el mismo ícono que no dejaban arrancar el servidor.

## Entrada 81 — La precisión de los precios por encima de todo

**Publicado:** vender por kilo, metro y litro, quién vendió, buscar por voz, instalación fácil, copias de seguridad con varios Drive y recuperación desde la pantalla, y la aplicación sin depender de Caddy.

**Lo que decidió el dueño**
- Las listas se leen con recetas hechas de datos, nunca con código guardado en la base. Los lectores viejos quedan de control hasta que él avise.
- «Cualquier mínima falla es catastrófica y hace inútil toda la aplicación»: ante la duda, la lista espera. Si las recetas no llegan a ese nivel, se busca otra forma.
- La perfección se alcanza con preguntas al empleado, no dejando que la IA invente.
- Idea suya, adoptada: reconstruir la planilla con lo leído y compararla con la original. Encontró así un control mejor que varios que ya estaban pedidos.
- Idea suya, adoptada: mostrar la fila de la planilla en el detalle del producto.
- El segundo programa que abre cada planilla, en Python, para asegurarse de que no comparta librerías con el primero.
- No quiso que confirmaran dos personas: complicaba el proceso.
- La 1.0.0 nace el día que él pida armar producción, no antes.
- Las frases de Privacidad se cambian sin esperar su aprobación; las lee al final.

**Correcciones del dueño al agente**
- El agente dijo que las recetas servían para la mayoría de los proveedores sin haberlo probado. Hizo falta un ensayo para saberlo.
- El agente contestó tres veces sobre los riesgos de una fila mezclando errores del proveedor con errores de la aplicación. El dueño tuvo que acotar la pregunta cada vez.
- Preguntó si había controles repetidos en la lista: había uno de más y dos que se podían juntar.
- Notó que correr comandos en el servidor por una regla del navegador no tenía sentido; de ahí salió que la aplicación no dependa de Caddy.

**Lo que sirvió**
- Revisar con otro agente y arruinar planillas a propósito: con las listas reales dio cero errores, y con las arruinadas aparecieron fallas que ninguna prueba mostraba.
- Seguir hasta el fondo una prueba de la caja que fallaba: era la prueba, y el primer arreglo del agente, en la aplicación, estaba mal. Lo mostró otra prueba que ya existía.
- El dueño pide el porcentaje y lo que falta en cada aviso.

# Constitución del proyecto

> Reglas de más alto nivel del proyecto. **Prevalecen sobre cualquier otro documento**
> (requerimientos, casos de uso, ADR, plan, código). Todo agente o persona que trabaje en el
> proyecto debe leerla antes de empezar. Solo se modifica con aprobación explícita del responsable
> del proyecto, mediante un branch propio.

## Artículo 1 — La especificación es la fuente de verdad

1.1. El proyecto sigue un proceso **SDD (Spec-Driven Development)** adaptado: primero se especifica,
después se construye.
1.2. El código debe poder descartarse y regenerarse a partir de `docs/`. Un cambio de
comportamiento que no actualiza la especificación está incompleto.
1.3. Todo artefacto lleva un identificador estable (`RF-`, `RNF-`, `CU-`, `ADR-`, `Q-`)
para poder trazarlo del requerimiento al código y a la prueba.

## Artículo 2 — Fases y roles

2.1. Orden de las fases de un **proyecto que empieza**: **análisis** (rol Business Analyst) → **casos de uso** → **UI/UX**
(diseño de las pantallas) → **diseño arquitectónico de UI** → **planificación** → **construcción del frontend** →
**arquitectura general** → **planificación** → **construcción**. El responsable explica las dos
últimas al llegar a ellas.
2.1.1. El **diseño arquitectónico de UI** asume que no hay backend y que todos los datos son mocks.
Decide tecnologías, estructura de carpetas, organización del código y buenas prácticas para
construir una **biblioteca de componentes** que reproduzca al 100 % el diseño aprobado de computadora.
2.1.2. La **construcción del frontend** solo hace componentes y pantallas con datos de prueba.
La **aplicación aprobada** (`src/frontend`) **es la referencia visual**: un cambio visual que se
aparte de lo aprobado se muestra antes al responsable.
2.1.3. La **vista de computadora de la aplicación es la fuente de verdad visual**: ante una
contradicción con la del celular, manda la de computadora. **El celular tiene todo lo que tiene la
computadora**, adaptado a su pantalla con las buenas prácticas de diseño para celular; solo cambia
lo que usa la cámara (el celular usa la suya directo; la computadora, la suya o la del celular
conectado) y las ayudas «?», que en el celular no van. **Ante la duda sobre un comportamiento, el
celular hace lo mismo que la computadora.** Todo cambio en el celular que se aparte de lo aprobado o
de la computadora se consulta antes con el responsable, con capturas de cómo está y cómo quedaría.
2.1.4. La **planificación** divide la construcción en tareas: por dónde se empieza, qué entra en
cada una, de cuáles depende y cómo se verifica. La construcción empieza solo cuando el responsable
aprueba el plan. Cada etapa termina cuando el responsable lo dice.
2.1.5. Todo plan analiza la **paralelización**: qué tareas pueden hacer varios agentes a la vez.
Solo se paraleliza donde ahorra tiempo de desarrollo, contando el retrabajo y las
incompatibilidades que genera (por ejemplo, sobre una base que todavía cambia) y el ritmo de
revisión del responsable.
2.1.6. La **arquitectura general** la hace un agente con rol de **arquitecto de aplicaciones**.
Partiendo de la UI aprobada, analiza lo que falta del frontend, diseña el backend y todo otro
aspecto técnico de la aplicación: lenguajes, frameworks, librerías, base de datos, despliegue,
respaldos, seguridad y demás. Prioriza el **rendimiento**: poco consumo de batería, respuestas
rápidas y datos por la red optimizados, para no gastar datos móviles fuera del wifi. Aplica los
mismos principios del frontend: reutilización de código, KISS y YAGNI. La arquitectura se optimiza
para que la **mantengan y la lean agentes de IA**, no personas, con las mismas reglas que la
construcción de las pantallas (artículos 10 y 12). Su **única restricción son los requerimientos
funcionales**: todo lo demás (lenguajes, frameworks, librerías, base de datos, alojamiento, e incluso
lo ya elegido para el frontend) lo decide él, con una justificación técnica
para cada decisión. Los objetivos de este punto son criterios para evaluar sus decisiones, no
soluciones impuestas.
2.1.7. En la arquitectura general se definen por completo los **requisitos no funcionales**. El
arquitecto le pregunta al responsable lo que haga falta para definirlos.
2.1.8. **Cada decisión técnica** de la arquitectura general se registra en un **ADR** que el
responsable aprueba.
2.2. No se escribe código de la aplicación hasta cerrar la fase de análisis.
2.3. Las decisiones técnicas que surjan antes de la arquitectura general se registran como ADR de
tipo OK; esa fase las revisa.
2.4. Una **ampliación** (una funcionalidad nueva que el responsable pide sobre la aplicación ya construida)
sigue estas fases, en orden: **análisis** → **diseño** → **planificación** → **construcción** → **auditoría de
seguridad**.
2.4.1. El **análisis** escribe los requerimientos y los casos de uso, y el responsable aprueba cada uno con su
tipo (artículo 3).
2.4.2. El **diseño** registra cada decisión técnica en un ADR que el responsable aprueba. El diseño de las
pantallas nuevas o cambiadas es una tarea del plan, con sus capturas (2.1.2 y 2.1.3).
2.4.3. La **planificación** sigue 2.1.4 y 2.1.5: tarjetas en el plan de construcción, con lo que lee cada
tarea, de qué es dueña, de cuáles depende y cuándo está lista. La construcción empieza cuando el responsable
aprueba el ADR y las tarjetas.
2.4.4. La **auditoría de seguridad** la hacen agentes que no construyeron la ampliación, uno por área (servidor,
pantallas, despliegue), sobre el código que la ampliación agregó o cambió. Cada hallazgo se corrige en una
tarea propia o el responsable lo acepta de forma explícita. La ampliación termina cuando el responsable lo dice.

## Artículo 3 — Tipos de respuesta: SI, OK y NO

Cada decisión del responsable del proyecto se registra con su **tipo**, que define cuánto obliga:

| Tipo | Significado | ¿Quién puede cambiarla? |
|---|---|---|
| **SI** | **Regla inamovible.** Es una restricción que todo requerimiento presente y futuro debe respetar. | Solo el responsable del proyecto, de forma explícita. Se puede cuestionar, pero el argumento para cambiarla tiene que ser **muy fuerte** y la aprobación del cambio, **explícita**. |
| **OK** | **Me gusta la idea / nice to have.** Se aplica si se puede hacer bien. No es una restricción. | El agente puede cambiarla **por su cuenta, sin preguntar**, si más adelante encuentra una manera mejor o si aplicarla trae consecuencias negativas. Debe **registrar el cambio y su motivo** en el documento de decisiones. |
| **NO** | Rechazo de la propuesta. | Se puede volver a proponer solo con argumentos o información nueva. |

3.1. Si una respuesta no deja claro su tipo, **se pregunta**; no se supone.

## Artículo 4 — Nada se da por aceptado

4.1. Ninguna propuesta se considera aceptada sin una respuesta explícita.
4.2. Toda pregunta que quede sin responder **se vuelve a preguntar** en la ronda siguiente, hasta
obtener respuesta.

## Artículo 5 — Cuestionar antes de aceptar

5.1. Cuando una respuesta del responsable del proyecto **contradice la recomendación** del agente,
antes de registrarla el agente debe **exponer las desventajas** de esa decisión (y, si existe, una
alternativa).
5.2. La decisión final es siempre del responsable del proyecto. Una vez confirmada, se registra
con su tipo (Artículo 3) junto con las desventajas que se aceptaron.

## Artículo 6 — Mínima carga manual de datos

6.1. Se evita siempre que se pueda que los usuarios ingresen datos a mano. Se prefieren la cámara,
el código de barras, la voz, la biometría, la lectura automática de archivos y la generación
automática de código.
6.2. Toda excepción debe estar **justificada explícitamente** en la especificación, indicando si es
temporal y bajo qué condición se elimina.

## Artículo 7 — Facilidad de uso

7.1. El sistema debe resultarle al usuario final **más fácil que el papel**. Los usuarios no tienen
conocimientos informáticos.
7.2. Ante dos alternativas funcionalmente equivalentes se elige la que exige menos pasos y menos
decisiones al usuario.

## Artículo 8 — Flujo de trabajo

8.1. `main` es la rama por defecto y va al ambiente de pruebas. Producción es otro ambiente, y
cambia de versión **solo cuando el responsable lo aprueba**.
8.2. Cada **tarea** tiene su **branch** con nombre descriptivo (`docs/...`, `feat/...`,
`fix/...`). Mientras se trabaja se hacen **commits chicos** en ese branch; el branch
puede crecer si sus commits están bien divididos.
8.3. El **pull request** se crea **solo cuando la tarea del branch está terminada**.
8.4. El agente que habla con el responsable mergea cada PR a `main` cuando **todos los chequeos están
en verde** y, si toca plata, permisos o datos privados, cuando otro agente ya lo revisó. Antes le
consulta al responsable lo que cambia el sistema, y después le cuenta en palabras qué entró. Nunca se
sigue trabajando en un branch mergeado: el trabajo nuevo va en un branch nuevo desde `main`.
8.5. Excepción: los cambios en `proceso-sdd/` no necesitan revisión; se suben **directo a `main`**,
sin branch ni PR.
8.6. Cuando una tarea agrega una **librería nueva**, el agente revisa su **licencia**. Si pone
condiciones para usar o vender el producto, no se descarta por eso: se le informan al responsable
las condiciones para cumplirla, incluida la opción de comprar una licencia, y el responsable decide.
Si la tarea no agrega librerías, no hace falta la revisión. Lo de terceros queda listado en
`TERCEROS.md`.

## Artículo 9 — Registro del proceso

9.1. Los pasos relevantes del proceso y de la interacción con el responsable del proyecto se
registran en `proceso-sdd/`, de forma genérica e independiente del producto.
9.2. `proceso-sdd/` guarda datos en bruto que se procesan al terminar el proyecto. Los agentes no lo
leen, no lo buscan ni lo citan salvo pedido del responsable. Solo el agente que habla con el
responsable escribe ahí, sin que se lo pidan: lo que le gusta, sus correcciones y sus
arrepentimientos sobre el proceso.

## Artículo 10 — Documentación orientada a agentes

10.1. La especificación la leen principalmente agentes de IA: debe ser **concisa**, describir el
**estado actual** (qué debe hacer el sistema) y consumir pocos tokens.
10.2. No se documenta la historia de cómo se llegó a cada requisito (rondas de preguntas, versiones
anteriores): esa historia queda en git y, a nivel proceso, en `proceso-sdd/`.
10.3. Las preguntas abiertas viven en un único documento que se achica a medida que se responden.
10.4. Un ADR describe siempre la **decisión vigente**: si la decisión cambia, el ADR se reescribe en
el lugar (o se agrega uno nuevo y se borra el viejo). La historia queda en git.

## Artículo 11 — Cuidado de la información

11.1. Todo material recibido se revisa antes de subirlo al repositorio. No se publican datos
personales de terceros aunque vengan junto con material autorizado.

## Artículo 12 — Código orientado a agentes

12.1. Rige para **todo el código** del proyecto: frontend, backend, scripts y pruebas. El código lo
escriben y lo leen principalmente agentes de IA: debe poder entenderse y cambiarse leyendo pocos
archivos y gastando pocos tokens.
12.2. **KISS y YAGNI:** se construye lo que hace falta hoy, de la forma más simple.
12.3. **Responsabilidad única:** cada módulo hace una sola cosa. El código se organiza **por caso de
uso**, no por capa técnica, para que un cambio toque pocas carpetas.
12.4. Ninguna abstracción (interfaz, componente base, capa genérica) sin **dos usos reales** hoy.
12.5. **Cada regla del negocio vive en un solo lugar**. No se unifica código que solo se parece.
12.6. **Convenciones fijas**, escritas una vez en `src/CONVENTIONS.md` y respetadas siempre:
estructura, nombres, glosario del dominio (término de la especificación → nombre en el código) y
nombres únicos en todo el proyecto, para que una búsqueda encuentre una sola cosa. Si un cambio
necesita apartarse de una convención, primero se cambia la convención; no hay excepciones sueltas.
12.7. **Límites medibles verificados por una herramienta** (complejidad, largo de funciones y
archivos, anidamiento, parámetros, dependencias entre carpetas): una regla que no se verifica
automáticamente es solo una sugerencia. Los límites evitan archivos enormes sin fragmentar el
código en piezas tan chicas que haya que abrir muchas para entender una.
12.8. Lo reutilizable en otros proyectos queda separado de lo propio del producto. Los datos de
prueba quedan separados del código y de las reglas.
12.9. **Idioma:** código y comentarios en inglés (menos tokens y coherencia con los nombres). La
especificación y la conversación con el responsable siguen en castellano. Los comentarios explican
solo el porqué, y cada pantalla o caso de uso cita su identificador (1.3).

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

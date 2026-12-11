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
1.3. Todo artefacto lleva un identificador estable (`D-`, `RF-`, `RNF-`, `RN-`, `CU-`, `ADR-`, `P-`)
para poder trazarlo de la decisión al código y a la prueba.

## Artículo 2 — Fases y roles

2.1. Orden de las fases: **análisis** (rol Business Analyst) → **casos de uso** → **plan de
proyecto** (rol Project Manager) → **UI/UX** (maquetas) → **desarrollo**.
2.2. No se escribe código de la aplicación hasta cerrar la fase de análisis.
2.3. Las decisiones técnicas que surjan en cualquier fase se registran como **ADR**.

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

8.1. `main` es el único ambiente (pruebas) y la rama por defecto.
8.2. Todo cambio llega a `main` mediante **branches atómicos con nombre descriptivo**
(`docs/...`, `proceso/...`, `feat/...`, `fix/...`), revisados y mergeados por el responsable del proyecto.
8.3. El agente **avisa** cada branch listo para revisar, con su contenido y el orden de merge sugerido.

## Artículo 9 — Registro del proceso

9.1. Los pasos relevantes del proceso y de la interacción con el responsable del proyecto se
registran en `proceso-sdd/`, de forma genérica e independiente del producto.

## Artículo 10 — Cuidado de la información

10.1. Todo material recibido se revisa antes de subirlo al repositorio. No se publican datos
personales de terceros aunque vengan junto con material autorizado.

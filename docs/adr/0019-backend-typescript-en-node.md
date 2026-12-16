# ADR-0019 — Backend en TypeScript sobre Node.js

- **Estado:** Aceptado (arquitectura); en revisión por ADR-0044 (propone mantenerlo)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RF-PR-01 a RF-PR-11, RF-CC-04, RF-VE-09; RNF-10, RNF-11, RNF-24

## Contexto
Hay que elegir el lenguaje y el entorno del servidor. Usar el mismo lenguaje que el frontend **no es un
requisito**. Lo que sí pesa: varias reglas del negocio las necesitan **los dos lados**. El cliente
calcula al instante el precio sugerido, el total redondeado, la deuda a precio actual y la caja
esperada (pantallas aprobadas); el servidor las aplica de verdad al guardar. Hoy esas reglas están en
`src/shared/` (unas 25 funciones). El servidor es una VPS de Oracle; la carga es mínima
(`devices.concurrent` = 2, `sales.perDay` = 50).

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **TypeScript en Node LTS** | Reusa `src/shared` sin copiar ni generar código; un solo lenguaje, linter, formato y límites (art. 12.6, 12.7); lo que mejor escriben los agentes; muy estable | Más memoria y CPU que Go (unos 50–80 MB en reposo: sobra en la VPS); los tipos no validan en tiempo de ejecución (hace falta validar entradas) |
| TypeScript en Bun o Deno | Lo mismo, arranque más rápido, herramientas incluidas | Menos estables y menos conocidos; compatibilidad con librerías nativas (SQLite) menos probada |
| Go | Binario único, muy liviano, despliegue trivial | Las reglas compartidas quedan en **dos lenguajes** (rompe art. 12.5) o el cliente pregunta todo al servidor (rompe `time.search` y el total al instante); dos juegos de convenciones |
| Python, Kotlin/Java, C# | Ecosistemas grandes | Los mismos problemas que Go y más consumo; más ceremonia (Java/C#) |

## Decisión
- El backend se escribe en **TypeScript estricto** y corre en **Node.js LTS** (la versión LTS activa
  al empezar la construcción; se fija en `package.json` → `engines` y en `.nvmrc`).
- Las reglas del negocio y los tipos del contrato viven **una sola vez** en `src/shared/` y los usan los
  dos lados. **El servidor es la autoridad:** recalcula todo lo que el cliente muestra antes de
  guardarlo.
- Cada entrada del servidor se valida en tiempo de ejecución (la librería se decide en el ADR de la API).

## Justificación
- **Agentes:** una regla, un archivo, un lenguaje. Un agente que cambia el redondeo toca un archivo y
  los dos lados quedan iguales. Las mismas reglas de ESLint y los mismos límites verificados en todo
  `src/`.
- **Rendimiento:** el cliente sigue calculando al instante sin ir al servidor.
- **KISS y reutilización:** se aprovechan las reglas ya escritas y probadas visualmente.
- **Costo:** Node entra de sobra en la capa gratuita de Oracle.

## Lo que se pierde
- Algo más de memoria y CPU que Go: irrelevante con 2 dispositivos. Se revisa si `time.server` supera
  su umbral y la causa es el entorno.
- La validación en tiempo de ejecución es un paso que TypeScript no da solo.

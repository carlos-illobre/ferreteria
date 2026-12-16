# Architecture Decision Records (ADR)

Cada decisión técnica relevante se registra como un ADR numerado. Un ADR aceptado no se edita:
si cambia la decisión, se crea uno nuevo que lo **reemplaza**.

Estados: `Preliminar (OK)` | `Propuesto` → `Aceptado` | `Rechazado` | `Retirado` | `Reemplazado por ADR-XXXX` | `Confirmado por ADR-XXXX` (una revisión lo mantuvo).

Los ADR 0001–0005 fueron **preliminares** (tipo OK, Constitución art. 2.3): la arquitectura general
reemplazó el 0001, el 0002, el 0003, el 0004 y el 0005. Los ADR 0006–0011 salen del **diseño arquitectónico de UI** (art. 2.1.1); el 0012, de la
**planificación** (art. 2.1.4). Desde el 0017, de la **arquitectura general**: cada uno se propone con
sus alternativas, su justificación y lo que se pierde, y el responsable lo aprueba o lo rechaza.

## Criterios de las decisiones de arquitectura

Lo único fijo es lo funcional (requerimientos, casos de uso y comportamiento de la aplicación aprobada).
Todo lo técnico se elige comparando alternativas con estos criterios, **en este orden de prioridad**
(decisión del responsable, 2026-12-16); cada comparación de un ADR los pesa en este orden:

1. **Seguridad y alta disponibilidad**, incluido el resguardo de los datos (RNF-01). Convive con lo ya
   elegido: restauración a mano, sin vigía (RNF-16); temporizadores solo como último recurso,
   justificados (RNF-28).
2. **Batería y datos móviles** de los dispositivos.
3. **Velocidad de respuesta** de la aplicación.
4. **Código optimizado para que lo analicen y mantengan agentes de IA** (Constitución art. 10 y 12):
   archivos y tokens que hay que leer para entender o cambiar un caso de uso; organización por caso de
   uso; cada regla en un solo lugar; poca «magia» (código generado, convenciones implícitas); límites
   verificados por herramientas; herramientas conocidas y estables; convenciones que entran en pocas
   líneas de `src/CONVENTIONS.md`.
5. **Uso eficiente del disco** del servidor, para no pasar nunca su capacidad (RNF-27).
6. **Memoria optimizada**, para que entren más aplicaciones en la VPS (RNF-27).
7. **Uso eficiente de la CPU** (RNF-27).

Con empate: KISS / YAGNI y reutilización (lo ya hecho cuenta como costo de cambiarlo, no como
obligación) y el costo en dinero y en trabajo de una sola persona.

Un ADR que depende de un supuesto medido (RNF-20) lo cita con su umbral de revisión.

| ADR | Título | Estado |
|---|---|---|
| [0000](0000-plantilla.md) | Plantilla | — |
| [0001](0001-especificacion-como-fuente-de-verdad.md) | Especificación en Markdown dentro del repo como fuente de verdad (SDD) | Reemplazado por ADR-0017 |
| [0002](0002-aplicacion-web-progresiva.md) | Aplicación web progresiva (PWA) única para laptop y celular | Reemplazado por ADR-0036 |
| [0003](0003-autenticacion-google-y-passkeys.md) | Login con Google + passkeys (huella) y login en laptop por QR | Reemplazado por ADR-0031 |
| [0004](0004-lectura-de-remitos-con-ia.md) | Lectura de remitos y facturas con un modelo de IA con visión | Reemplazado por ADR-0034 |
| [0005](0005-parsers-como-codigo-generado-por-ia.md) | Parsers de listas de precios como código generado por IA | Reemplazado por ADR-0025 |
| [0006](0006-ui-preact-signals-typescript.md) | UI con Preact, Signals y TypeScript | Aceptado (diseño de UI) |
| [0007](0007-ui-css-tokens-y-temas.md) | CSS: tokens, capas y CSS Modules | Aceptado (diseño de UI) |
| [0008](0008-ui-estructura-de-src.md) | Estructura de `src/` y regla de dependencias | Aceptado (diseño de UI) |
| [0009](0009-ui-celular-y-computadora.md) | Un componente para celular y computadora | Aceptado (diseño de UI) |
| [0010](0010-ui-comparacion-visual-provisoria.md) | Comparación visual provisoria contra la maqueta | Reemplazado por ADR-0015 |
| [0011](0011-ui-verificacion-publicacion-y-formato.md) | Revisión automática, publicación del frontend y formato del código | Aceptado (diseño de UI); punto 2 reemplazado por ADR-0015 |
| [0012](0012-ui-piezas-del-negocio-compartidas.md) | Piezas del negocio compartidas entre funcionalidades | Aceptado (planificación) |
| [0013](0013-ui-iconos-de-la-maqueta.md) | Íconos: los SVG de la maqueta | Aceptado (construcción) |
| [0014](0014-ui-animaciones-sin-limite-de-propiedades.md) | Animaciones: cualquier propiedad que mejore la experiencia | Aceptado (construcción) |
| [0015](0015-ui-sin-maqueta.md) | Sin maqueta: la aplicación aprobada es la referencia visual | Aceptado (construcción) |
| [0016](0016-ui-pruebas-visuales.md) | Pruebas visuales: capturas de la aplicación aprobada | Aceptado (construcción) |
| [0017](0017-especificacion-como-fuente-de-verdad.md) | Especificación en Markdown dentro del repo como fuente de verdad | Aceptado (arquitectura) |
| [0018](0018-stack-del-frontend.md) | Se mantiene el stack del frontend | Aceptado (arquitectura) |
| [0019](0019-backend-typescript-en-node.md) | Backend en TypeScript sobre Node.js | Aceptado (arquitectura); confirmado por ADR-0044 |
| [0020](0020-estructura-con-backend.md) | Estructura del repositorio con backend | Aceptado (arquitectura) |
| [0021](0021-base-de-datos-sqlite.md) | Base de datos SQLite | Aceptado (arquitectura) |
| [0022](0022-acceso-a-datos-y-migraciones.md) | Acceso a datos con Kysely, portable a PostgreSQL | Aceptado (arquitectura) |
| [0023](0023-montos-cantidades-fechas-y-stock.md) | Montos, cantidades, fechas, stock y lugar para la auditoría futura | Aceptado (arquitectura) |
| [0024](0024-metricas-de-los-supuestos.md) | Métricas de los supuestos | Aceptado (arquitectura) |
| [0025](0025-planillas-y-parsers.md) | Planillas: parsers en código, pedidos por issue y solo la última planilla | Aceptado (arquitectura) |
| [0026](0026-archivos-y-fotos.md) | Archivos y fotos | Aceptado (arquitectura) |
| [0027](0027-deshacer-sin-codigo-en-el-servidor.md) | Deshacer sin código de reversa en el servidor | Aceptado (arquitectura) |
| [0028](0028-api-por-caso-de-uso.md) | API: Hono, un pedido por pantalla y uno por acción, validada con Valibot | Aceptado (arquitectura) |
| [0029](0029-catalogo-en-el-dispositivo.md) | Catálogo en el dispositivo con cambios incrementales | Aceptado (arquitectura) |
| [0030](0030-tiempo-real-con-sse.md) | Tiempo real con SSE, solo con la pantalla visible | Aceptado (arquitectura) |
| [0031](0031-autenticacion-y-sesiones.md) | Ingreso con Google, passkeys y QR; sesiones en la base; dominio DuckDNS | Aceptado (arquitectura) |
| [0032](0032-servidor-y-despliegue.md) | Servidor y despliegue: un usuario propio con contenedor sin root en la VPS compartida (motor: ADR-0045) | Aceptado (arquitectura) |
| 0033 | Respaldos | Retirado: los respaldos se deciden al terminar el MVP (ver pendientes) |
| [0034](0034-lectura-de-documentos-con-ia.md) | Lectura de documentos con IA: la opción más barata que pase una prueba con fotos reales | Aceptado (arquitectura) |
| [0035](0035-lectura-de-codigos.md) | Lectura de códigos: nativa en Android, librería cargada al usarla en Windows | Aceptado (arquitectura) |
| [0036](0036-pwa-y-service-worker.md) | PWA con un service worker propio que solo guarda la aplicación | Aceptado (arquitectura) |
| [0037](0037-tareas-del-negocio-sin-temporizadores.md) | Tareas del negocio sin temporizadores: en el primer pedido del día | Aceptado (arquitectura) |
| [0038](0038-captura-de-sugerencias.md) | Captura de Sugerencias: la pantalla dibujada en el navegador | Aceptado (arquitectura) |
| [0039](0039-reportes-al-momento.md) | Reportes: consultas al momento, sin resúmenes guardados | Aceptado (arquitectura) |
| 0040 | Pruebas con backend | Retirado: las pruebas se definen en la etapa de construcción (ver pendientes) |
| [0041](0041-ci-cd-y-versiones.md) | CI/CD y versiones: despliegue de `main`, migraciones al arrancar y número de API | Aceptado (arquitectura) |
| 0042 | Observabilidad y alertas | Retirado: después del MVP (ver pendientes) |
| [0043](0043-seguridad.md) | Seguridad: servidor cerrado, cabeceras estrictas, cookies `__Host-` y pocas dependencias | Aceptado (arquitectura) |
| [0044](0044-lenguaje-del-backend-con-recursos-del-servidor.md) | Lenguaje del backend, revisado por el uso de recursos del servidor: se mantiene TypeScript en Node | Aceptado (arquitectura) |
| [0045](0045-contenedores-sin-demonio.md) | Contenedores sin demonio: Podman sin root con Quadlet en lugar de Docker sin root | Aceptado (arquitectura) |

## Decisiones de arquitectura pendientes

| Decisión | Qué decide | Revisa |
|---|---|---|
| Pruebas (en la etapa de construcción) | Cómo se prueba todo: herramientas, datos inventados, backend en las pruebas visuales y vistas previas | ADR-0016 |
| Observabilidad y alertas (después del MVP) | Registros consultables, errores del navegador, avisos por correo (RNF-24) | — |
| Producción (después del MVP) | Dos instancias, despliegue sin corte, migraciones solo aditivas en la ventana (RNF-17, ADR-0021) | ADR-0032 |
| Respaldos (al terminar el MVP) | Pérdida máxima, retención, dónde y copia fuera de Oracle, antes de pasar a producción (RNF-01) | — |

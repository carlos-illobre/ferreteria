# Architecture Decision Records (ADR)

Cada decisión técnica relevante se registra como un ADR numerado. Un ADR aceptado no se edita:
si cambia la decisión, se crea uno nuevo que lo **reemplaza**.

Estados: `Preliminar (OK)` | `Propuesto` → `Aceptado` | `Rechazado` | `Reemplazado por ADR-XXXX`.

Los ADR 0001–0005 fueron **preliminares** (tipo OK, Constitución art. 2.3): la arquitectura general
reemplazó el 0001 y el 0005 y revisa el resto en el segundo bloque. Los ADR 0006–0011 salen del **diseño arquitectónico de UI** (art. 2.1.1); el 0012, de la
**planificación** (art. 2.1.4). Desde el 0017, de la **arquitectura general**: cada uno se propone con
sus alternativas, su justificación y lo que se pierde, y el responsable lo aprueba o lo rechaza.

## Criterios de las decisiones de arquitectura

Lo único fijo es lo funcional (requerimientos, casos de uso y comportamiento de la aplicación aprobada).
Todo lo técnico se elige comparando alternativas con estos criterios:

1. **Para agentes de IA** (Constitución art. 10 y 12): archivos y tokens que hay que leer para entender o
   cambiar un caso de uso; organización por caso de uso; cada regla en un solo lugar; poca «magia»
   (código generado, convenciones implícitas); límites verificados por herramientas; herramientas
   conocidas y estables; convenciones que entran en pocas líneas de `src/CONVENTIONS.md`.
2. **Rendimiento:** batería, respuesta rápida, pocos datos móviles.
3. **KISS / YAGNI y reutilización** (lo ya hecho cuenta como costo de cambiarlo, no como obligación).
4. **Costo:** dinero y trabajo de una sola persona.
5. **Resguardo de los datos** (RNF-01).

Un ADR que depende de un supuesto medido (RNF-20) lo cita con su umbral de revisión.

| ADR | Título | Estado |
|---|---|---|
| [0000](0000-plantilla.md) | Plantilla | — |
| [0001](0001-especificacion-como-fuente-de-verdad.md) | Especificación en Markdown dentro del repo como fuente de verdad (SDD) | Reemplazado por ADR-0017 |
| [0002](0002-aplicacion-web-progresiva.md) | Aplicación web progresiva (PWA) única para laptop y celular | Preliminar (OK) |
| [0003](0003-autenticacion-google-y-passkeys.md) | Login con Google + passkeys (huella) y login en laptop por QR | Preliminar (OK) |
| [0004](0004-lectura-de-remitos-con-ia.md) | Lectura de remitos y facturas con un modelo de IA con visión | Preliminar (OK) |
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
| [0016](0016-ui-pruebas-visuales.md) | Pruebas visuales: capturas de la aplicación aprobada | Propuesto (construcción) |
| [0017](0017-especificacion-como-fuente-de-verdad.md) | Especificación en Markdown dentro del repo como fuente de verdad | Aceptado (arquitectura) |
| [0018](0018-stack-del-frontend.md) | Se mantiene el stack del frontend | Aceptado (arquitectura) |
| [0019](0019-backend-typescript-en-node.md) | Backend en TypeScript sobre Node.js | Aceptado (arquitectura) |
| [0020](0020-estructura-con-backend.md) | Estructura del repositorio con backend | Aceptado (arquitectura) |
| [0021](0021-base-de-datos-sqlite.md) | Base de datos SQLite | Aceptado (arquitectura) |
| [0022](0022-acceso-a-datos-y-migraciones.md) | Acceso a datos con Kysely, portable a PostgreSQL | Aceptado (arquitectura) |
| [0023](0023-montos-cantidades-fechas-y-stock.md) | Montos, cantidades, fechas, stock y lugar para la auditoría futura | Aceptado (arquitectura) |
| [0024](0024-metricas-de-los-supuestos.md) | Métricas de los supuestos | Aceptado (arquitectura) |
| [0025](0025-planillas-y-parsers.md) | Planillas: parsers en código, pedidos por issue y solo la última planilla | Aceptado (arquitectura) |
| [0026](0026-archivos-y-fotos.md) | Archivos y fotos | Aceptado (arquitectura) |
| [0027](0027-deshacer-sin-codigo-en-el-servidor.md) | Deshacer sin código de reversa en el servidor | Aceptado (arquitectura) |

## Decisiones de arquitectura pendientes

Se escriben después de que el responsable apruebe el primer bloque, en este orden:

| Decisión | Qué decide | Revisa |
|---|---|---|
| API | Framework HTTP, forma de los pedidos (uno por pantalla, uno por acción), compresión, idempotencia, validación de entradas, estados de error del cliente | — |
| Catálogo en el dispositivo | Copia del catálogo con cambios incrementales o búsqueda en el servidor | — |
| Tiempo real | Celular lector de la laptop, foto desde el celular, QR del ingreso; solo con la pantalla visible | — |
| Autenticación y sesiones | Google, passkeys, QR, duración de sesiones (RNF-19), dominio DuckDNS para Google y passkeys | ADR-0003 |
| Lectura con IA | Proveedor (prueba con fotos reales), esquema, tope de gasto (RNF-23) | ADR-0004 |
| Lectura de códigos | Nativa en Android; librería cargada al usarla en Windows | — |
| Captura de Sugerencias | Cómo se saca la captura de la pantalla | — |
| PWA | *Service worker*, instalación, actualización al abrir (RNF-17) | ADR-0002 |
| Tareas del negocio sin temporizadores | Costos fijos recurrentes del mes y pedidos atrasados, calculados al abrir sus pantallas o en el primer pedido del día; reintentos de planillas al arrancar | — |
| Reportes | Consultas al momento o resúmenes | — |
| Pruebas con backend | Datos inventados, pruebas visuales y vistas previas sin mocks | ADR-0016 |
| Servidor y despliegue | VPS de Oracle ya creada, DuckDNS con HTTPS, proxy, las dos instancias alternadas (ADR-0021), restauración a mano con un script (RNF-16), primer usuario | — |
| CI/CD y versiones | Despliegue de `main`, migraciones, cliente viejo con servidor nuevo | ADR-0011 |
| Respaldos (al terminar el MVP) | Pérdida máxima, retención, dónde y copia fuera de Oracle, antes de pasar a producción (RNF-01) | — |
| Observabilidad y alertas | Registros, errores del navegador, avisos por correo (RNF-24) | — |
| Seguridad | Servidor, cabeceras, cookies, límites, secretos, dependencias | — |

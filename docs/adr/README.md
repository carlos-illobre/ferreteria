# Architecture Decision Records (ADR)

Cada decisión técnica relevante vive en un solo ADR numerado. Un ADR describe siempre la **decisión
vigente**: si la decisión cambia, el ADR se reescribe en el lugar (o se agrega uno nuevo y se borra el
viejo). La historia queda en git. Los números no se reutilizan; los huecos son ADR borrados.

Estados: `Propuesto` → `Aceptado (<fase>)`.

## Criterios de las decisiones de arquitectura

Lo único fijo es lo funcional (requerimientos, casos de uso y comportamiento de la aplicación aprobada).
Todo lo técnico se elige comparando alternativas con estos criterios, **en este orden de prioridad**
(decisión del responsable); cada ADR los pesa en este orden:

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

## Índice

| ADR | Título | Estado |
|---|---|---|
| [0000](0000-plantilla.md) | Plantilla | — |
| [0006](0006-stack-del-frontend.md) | Stack del frontend: Preact, Signals, TypeScript y Vite | Aceptado (arquitectura) |
| [0007](0007-ui-css-tokens-y-temas.md) | CSS: tokens, capas y CSS Modules | Aceptado (diseño de UI) |
| [0008](0008-ui-estructura-de-src.md) | Estructura de `src/` y regla de dependencias | Aceptado (diseño de UI) |
| [0009](0009-ui-celular-y-computadora.md) | Un componente para celular y computadora | Aceptado (diseño de UI) |
| [0011](0011-ui-revision-automatica-y-formato.md) | Revisión automática y formato del código | Aceptado (diseño de UI) |
| [0012](0012-ui-piezas-del-negocio-compartidas.md) | Piezas del negocio compartidas entre funcionalidades | Aceptado (planificación) |
| [0013](0013-ui-iconos.md) | Íconos: SVG de Lucide copiados en el código | Aceptado (construcción) |
| [0014](0014-ui-animaciones-sin-limite-de-propiedades.md) | Animaciones: cualquier propiedad que mejore la experiencia | Aceptado (construcción) |
| [0015](0015-ui-referencia-visual-y-publicacion.md) | Referencia visual: la aplicación aprobada, publicada por rama | Aceptado (construcción) |
| [0016](0016-ui-pruebas-visuales.md) | Pruebas visuales: capturas de la aplicación aprobada | Aceptado (construcción) |
| [0017](0017-especificacion-como-fuente-de-verdad.md) | Especificación en Markdown dentro del repo como fuente de verdad | Aceptado (arquitectura) |
| [0019](0019-backend-typescript-en-node.md) | Backend en TypeScript sobre Node.js | Aceptado (arquitectura) |
| [0020](0020-estructura-con-backend.md) | Estructura del backend dentro del repositorio | Aceptado (arquitectura) |
| [0021](0021-base-de-datos-sqlite.md) | Base de datos SQLite | Aceptado (arquitectura) |
| [0022](0022-acceso-a-datos-y-migraciones.md) | Acceso a datos con Kysely, portable a PostgreSQL | Aceptado (arquitectura) |
| [0023](0023-montos-cantidades-fechas-y-stock.md) | Montos, cantidades, fechas, stock y punto de enganche de la auditoría | Aceptado (arquitectura) |
| [0024](0024-metricas-de-los-supuestos.md) | Métricas de los supuestos | Aceptado (arquitectura) |
| [0025](0025-planillas-y-parsers.md) | Planillas: cómo se leen los archivos, pedidos por issue y solo la última planilla | Aceptado (arquitectura) |
| [0026](0026-archivos-y-fotos.md) | Archivos y fotos | Aceptado (arquitectura) |
| [0027](0027-deshacer-sin-codigo-en-el-servidor.md) | Deshacer sin código de reversa en el servidor | Aceptado (arquitectura) |
| [0028](0028-api-por-caso-de-uso.md) | API: Hono, un pedido por pantalla y uno por acción, validada con Valibot | Aceptado (arquitectura) |
| [0029](0029-catalogo-en-el-dispositivo.md) | Catálogo en el dispositivo con cambios incrementales | Aceptado (arquitectura) |
| [0030](0030-tiempo-real-con-sse.md) | Tiempo real con SSE, solo con la pantalla visible | Aceptado (arquitectura) |
| [0031](0031-autenticacion-y-sesiones.md) | Ingreso con Google, passkeys y QR; sesiones y preferencias en la base; dominio DuckDNS | Aceptado (arquitectura) |
| [0032](0032-servidor-y-despliegue.md) | Servidor y despliegue: un usuario propio con contenedor sin root en la VPS compartida | Aceptado (arquitectura) |
| [0034](0034-lectura-de-documentos-con-ia.md) | Lectura de documentos con IA: la opción más barata que pase una prueba con fotos reales | Aceptado (arquitectura) |
| [0035](0035-lectura-de-codigos.md) | Lectura de códigos: nativa en Android, librería cargada al usarla en Windows | Aceptado (arquitectura) |
| [0036](0036-pwa-y-service-worker.md) | PWA con un service worker propio que solo guarda la aplicación | Aceptado (arquitectura) |
| [0037](0037-tareas-del-negocio-sin-temporizadores.md) | Tareas del negocio sin temporizadores: en el primer pedido del día | Aceptado (arquitectura) |
| [0038](0038-captura-de-sugerencias.md) | Captura de Sugerencias: la pantalla dibujada en el navegador | Aceptado (arquitectura) |
| [0039](0039-reportes-al-momento.md) | Reportes: consultas al momento, sin resúmenes guardados | Aceptado (arquitectura) |
| [0041](0041-ci-cd-y-versiones.md) | CI/CD y versiones: despliegue de `main`, migraciones al arrancar y número de API | Aceptado (arquitectura) |
| [0043](0043-seguridad.md) | Seguridad: servidor cerrado, cabeceras estrictas, cookies `__Host-` y pocas dependencias | Aceptado (arquitectura) |
| [0045](0045-contenedores-sin-demonio.md) | Contenedores sin demonio: Podman sin root con Quadlet | Aceptado (arquitectura) |
| [0046](0046-pruebas.md) | Pruebas: nacen de los requerimientos; el código que no ejercitan se elimina | Aceptado (arquitectura) |
| [0047](0047-roles-y-permisos.md) | Roles y permisos: módulo reutilizable `src/modules/access/`, permiso declarado en cada ruta y verificado en el servidor | Aprobado |
| [0048](0048-copias-de-seguridad-en-google-drive.md) | Copias de seguridad de la base, fuera del servidor, en Google Drive | Aceptado (arquitectura) |
| [0049](0049-secretos-y-numeros-desde-administracion.md) | Ajustes, secretos y números de la aplicación: qué va en `env`, qué en Administración y con qué resguardos | Aceptado (arquitectura) |
| [0050](0050-auditoria.md) | Auditoría: módulo reutilizable `src/modules/audit/`, una línea `audit(...)` en cada ruta que cambia algo | Aceptado (arquitectura) |
| [0051](0051-diagramas-bpmn.md) | Diagramas BPMN: módulo reutilizable `src/modules/bpmn/` con un editor propio en Preact y el XML en la base | Aceptado (arquitectura) |
| [0052](0052-anomalias-por-permiso.md) | Anomalías: módulo reutilizable `src/modules/anomalies/`, cada tipo con su permiso y errores inesperados incluidos | Aceptado (arquitectura) |
| [0053](0053-modulo-de-ingreso.md) | Ingreso y sesiones: módulo reutilizable `src/modules/signin/` | Aceptado (arquitectura) |
| [0054](0054-modulo-de-pedidos-seguros.md) | Pedidos seguros: módulo reutilizable `src/modules/request-guard/` con los controles comunes de cada pedido | Aceptado (arquitectura) |
| [0055](0055-kit-de-pantallas.md) | Kit de pantallas: módulos reutilizables `src/modules/ui-kit/` (piezas, tema, marco) y `src/modules/es-ar/` (textos y días) | Aceptado (arquitectura) |
| [0056](0056-modulo-avisos-por-permiso.md) | Avisos por permiso: módulo reutilizable `src/modules/notices/`; Ferrebress pone los tipos, quién mira y los días | Aceptado (arquitectura) |
| [0057](0057-preproduccion.md) | Preproducción: una instalación aparte en la máquina de producción, con copias de producción y sin copias propias | Aceptado (diseño) |
| [0058](0058-teclado.md) | Teclado: módulos reutilizables `src/modules/keyboard-navigation/` y `src/modules/shortcuts/`; una marca aparte del cursor y una tabla de atajos por persona | Aceptado (diseño) |
| [0059](0059-ver-planillas.md) | Ver las planillas: el servidor lee el archivo sin interpretarlo y manda las celdas como texto; la fila se une a su producto por el código | Aceptado (diseño) |
| [0060](0060-sin-internet.md) | Sin internet: lo cobrado se guarda cifrado en el dispositivo y el servidor lo registra al volver | Aceptado (diseño) |
| [0061](0061-recibos-de-sueldo.md) | Recibos de sueldo: módulo reutilizable `src/modules/payslip/`, valores con fecha y PDF hecho en el servidor | Aceptado (diseño) |
| [0062](0062-correo-del-negocio.md) | Correo del negocio: módulo reutilizable `src/modules/mailer/`, un Gmail que solo envía y su propio proyecto de Google | Aceptado (diseño) |
| [0063](0063-enlace-del-recibo.md) | Enlace del recibo de sueldo: se abre con la huella del celular que el empleado vinculó en persona | Aceptado (diseño) |
| [0064](0064-el-permiso-es-la-unidad.md) | El permiso es la unidad: roles de fábrica, y dos roles protegidos con permisos | Aceptado (arquitectura) |
| [0065](0065-alicuota-general-del-iva.md) | La alícuota general del IVA: guardada en cada producto que la sigue, con su historial | Aceptado (arquitectura) |
| [0066](0066-buscar-por-voz.md) | Buscar por voz: el dictado del navegador, no una IA; y qué reusarían recorrer y vender por voz | Aceptado (arquitectura) |
| [0067](0067-recetas-de-planillas.md) | Recetas: cada planilla se lee con datos, no con código | Aceptado (arquitectura) |
| [0068](0068-sin-depender-del-servidor-web.md) | La aplicación no depende del servidor web que tenga adelante | Aceptado (arquitectura) |

## Decisiones de arquitectura pendientes

| Decisión | Cuándo | Qué decide | ADR que toca |
|---|---|---|---|
| Respaldos y producción | Al terminar el MVP | Respaldos: decididos en ADR-0048 (Google Drive), una ampliación. Producción: dos instancias, despliegue sin corte y migraciones solo aditivas en la ventana (RNF-17) | ADR-0021, ADR-0032, ADR-0041, ADR-0048 |
| Observabilidad y alertas | Después del MVP | Registros consultables y avisos por correo (RNF-24); los errores inesperados del servidor y del navegador ya van a Anomalías | ADR-0052 |

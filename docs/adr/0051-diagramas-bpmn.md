# ADR-0051 — Diagramas BPMN: módulo reutilizable `src/modules/bpmn/` con un editor propio en Preact y el XML en la base

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-20
- **Requerimientos relacionados:** RF-PN-01 a RF-PN-21, CU-22; RF-US-15, RF-US-29, RF-CF-03, RF-GE-02, RF-GE-04;
  RNF-06, RNF-08, RNF-09, RNF-12, RNF-13, RNF-15, RNF-20, RNF-26, RNF-27, RNF-30; ADR-0006, ADR-0009, ADR-0014,
  ADR-0022, ADR-0026, ADR-0027, ADR-0028, ADR-0030, ADR-0036, ADR-0043, ADR-0046, ADR-0047,
  [ADR-0048](0048-copias-de-seguridad-en-google-drive.md), [ADR-0049](0049-secretos-y-numeros-desde-administracion.md),
  [ADR-0050](0050-auditoria.md), [ADR-0052](0052-anomalias-por-permiso.md)

## Contexto
- **El pedido:** el responsable quiere una pantalla para crear, editar y borrar diagramas BPMN de los procesos del
  negocio, con los elementos estándar.
  - Va **separada del producto**, para que otro proyecto la tome como base (Constitución 12.8), como
    `src/modules/access/` (ADR-0047).
  - Prioridad media, sin dependencias.
  - **No quiere marcas ni logos de terceros en la pantalla:** pide una librería propia con lo básico para este
    sistema.
- **Paridad:** el celular tiene todo lo que tiene la compu (Constitución 2.1.3, RNF-06), y la vista de la compu manda.
- **Hechos que obligan:**
  - **Primera carga** < 100 KB gzip de JS (RNF-12, `pnpm size`): hoy usa 73 KB. Cada pantalla ya se carga aparte
    (`lazy` en `app/routes/`).
  - **Service worker** (ADR-0036): guarda en caché todos los archivos del build, con hash e `immutable`. No hay modo
    sin conexión (RNF-15).
  - **CSP** `script-src 'self' 'wasm-unsafe-eval'; style-src 'self'` (`src/shared/security/siteHeaders.ts`).
  - **Cuerpos** ≤ 100 KB, salvo un archivo declarado con sesión, con el tope de su tipo (`bodyLimit` del módulo `request-guard`, armado en `app/requestGuard.ts`).
  - **Copias de seguridad solo de la base** ([ADR-0048](0048-copias-de-seguridad-en-google-drive.md)).
  - **Números del negocio en Administración; los de seguridad, en el archivo de configuración de seguridad**, que
    Administración no edita ([ADR-0049](0049-secretos-y-numeros-desde-administracion.md) §6).
  - **Auditoría** con una línea `audit(…)` en cada ruta que cambia algo, después de `allow` (ADR-0050).
  - **Dependencias** con versión exacta y licencia revisada (ADR-0043 §7, Constitución 8.6).
- **Tamaño esperado:** un elemento con su dibujo ocupa unos 0,5 KB de XML, y un proceso del local tiene 20 a 60
  elementos (10 a 30 KB). La primera tarea lo mide con los diagramas de prueba.

## Alternativas consideradas
Tamaños medidos el 2026-12-20 sobre los paquetes de npm, empaquetados y minificados con esbuild (gzip -9).

| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Editor | **A. Propio, en SVG con Preact 11, solo con los elementos de RF-PN-03** | Unos 20 a 30 KB gzip (estimado; se mide, §10); aspecto y botones de la aplicación; gestos del celular pensados desde el principio; teclado y lector de pantalla por elemento; código propio con los límites de ESLint y sin «magia» | Hay que escribir la interacción (arrastrar, conectar, carriles, deshacer, rutas de las flechas): unas 10 tareas (§11); menos pulido que un editor maduro al principio |
| | B. `diagram-js` 15.30 (MIT, sin cláusula de marca: revisado su `LICENSE` y su código) con figuras, reglas, importación y exportación BPMN propias, y `bpmn-moddle` | Trae arrastre, alineación, puntos de quiebre, deshacer, copiar y pegar y menú junto al elemento | ≈ 47 KB gzip con los módulos necesarios, más 5,5 KB de CSS, ≈ 17 KB de `bpmn-moddle` y la capa BPMN propia: ≈ 80 KB; trae un Preact 10 adentro; mantener el DI sincronizado con cada comando es rehacer la parte más grande de bpmn-js; carriles difíciles; táctil pobre (sin gestos del lienzo); inyección de dependencias y eventos implícitos (`didi`), difíciles de seguir para un agente; su caja de herramientas se restyla pero no se rearma |
| | bpmn-js (bpmn.io) | Editor BPMN completo | **Rechazado:** su licencia obliga a mostrar el logo de bpmn.io en el dibujo, y el responsable no lo quiere |
| | Librería genérica (maxGraph, JointJS, React Flow) o comercial (GoJS) | Piezas de diagramas listas | Igual hay que escribir BPMN y su XML; más peso; React Flow pide React; JointJS trae BPMN solo pago; GoJS es pago |
| XML | **Lector y escritor propios para el conjunto básico, sobre `saxen` 12.1 (MIT, 3,5 KB gzip)**, el mismo código en el servidor y el navegador | Lee solo lo que el editor dibuja; rechaza lo demás con su nombre; no expande entidades; chico | Código propio de mapeo (un caso por elemento) |
| | `bpmn-moddle` 10.4 (MIT) | Metamodelo completo de la norma | ≈ 17 KB gzip en el navegador para usar 8 de sus más de 100 tipos; igual hay que filtrar a mano lo que el editor no dibuja |
| Elementos fuera del conjunto al traer | **Rechazar el archivo diciendo qué tiene; las tareas de otro tipo pasan a tareas comunes, con aviso** | Lo guardado es siempre lo que se ve; mensaje claro | Un archivo con un evento de tiempo no entra hasta sacarlo |
| | Guardarlos sin mostrarlos | Nada se pierde al ir y volver | Lo que no se ve se rompe al editar (una flecha hacia un elemento borrado, un elemento fuera de su carril); la revisión del servidor ya no garantiza nada |
| Celular | **El mismo editor, con gestos propios** | Paridad completa | Conectar con el dedo es más lento que con el mouse |
| | Solo ver y bajar | Simple | Rompe la paridad: pide una excepción (2.1.3) |
| Dónde se guarda | **XML en la base** | Entra en las copias (ADR-0048); una transacción con la versión y el registro | La base crece con cada versión (acotado, §5) |
| | Archivo en `data/files/` | La base no crece | Las copias no lo llevan |
| Dos personas | **Versión del diagrama: se guarda solo si nadie guardó antes** (como los roles, ADR-0047) | Nadie pisa sin saberlo | La segunda persona elige: copia o descartar |
| | Mezclar cambios / bloquear | Nadie pierde / nadie choca | Mezclar XML es frágil; los bloqueos piden temporizadores (RNF-28) |

## Decisión

### 1. Módulo reutilizable
`src/modules/bpmn/` no sabe nada de Ferrebress, igual que `src/modules/access/` (ADR-0047 §1):
```
src/modules/bpmn/
  README.md               for the AI agent of ANOTHER project (English): what it does, how to adopt it, what the
                          host provides, the tables, the tests it must have, and «What full BPMN 2.0 still needs»
  shared/                 plain TypeScript (valibot, saxen); server and browser
    types.ts              BpmnModel, BpmnNode, BpmnFlow, Participant, Lane, Annotation, NodeKind, BpmnLimits,
                          BpmnRefusal
    bpmnLimits.ts         defaultBpmnLimits, bpmnLimitBounds (min/max, fixed here), clampBpmnLimits
    diagramSchemas.ts     diagramDraftSchema (name ≤ 80, description ≤ 300), diagramRefSchema
    readBpmn.ts           readBpmn(xml, limits) → { model, notices } or BpmnRefusal (§2)
    writeBpmn.ts          writeBpmn(model) → BPMN 2.0 XML with DI; the only writer
    checkModel.ts         references, one participant at most, every element drawn, caps, connection rules
    connectionRules.ts    which kind may connect to which (one table)
    emptyModel.ts         a new diagram: one start event
  server/                 kysely; only the host's backend imports it
    tables.ts             BpmnTables, BpmnMigration
    listDiagrams.ts readDiagram.ts listVersions.ts readVersion.ts
    createDiagram.ts saveDiagramXml.ts renameDiagram.ts restoreVersion.ts deleteDiagram.ts
    bpmnError.ts          BpmnError(status, refusal)
    bpmnFixtures.ts       in-memory SQLite for its tests
  migrations/<yyyymmddhhmm>_bpmn_<what>.ts
  client/                 the browser part, as in ADR-0052; here with Preact 11 and @preact/signals (below)
    rules (.ts, pure)     addNode, appendNext (place to the right, clear of others), connect, moveElements,
                          removeElements, rename, changeKind, laneOps (add, remove, resize, which lane holds a
                          point), routeFlow (right-angle route between two boxes), editHistory (undo/redo),
                          clipboard, hitTest, viewport (zoom/pan math), gestures (pointer events → pan, pinch,
                          drag), keyboardMap, labelLayout (text wrap), shapeSizes
    BpmnCanvas.tsx        the SVG: draws the model and turns pointer and keys into the rules above
    shapes/*.tsx          StartEvent, EndEvent, Task, Gateway, Participant, Lane, Flow, Annotation
    ElementPad.tsx        the buttons beside the selected element
    LabelEditor.tsx       the text box for a name, over the element
    diagramImage.ts       the live SVG, with light colors, to an SVG file or a PNG (canvas, 2×)
    bpmnEditor.css        every color, size and font through --bpmn-* variables
  fixtures/               good and bad .bpmn files (§6), also for the host's end-to-end tests
```
- **Dependencias del módulo:**
  - `shared/`: solo sí mismo, `valibot` y `saxen`;
  - `server/`: sí mismo, `shared/` y `kysely` (sin `sql`);
  - `client/`: sí mismo, `shared/`, `preact` y `@preact/signals`;
  - nunca `@backend`, `@shared`, `@frontend` ni otro `src/modules/*`.
  - El frontend de la aplicación importa `client/` y `shared/`; el backend, `server/` y `shared/`, como en cualquier
    módulo (`src/CONVENTIONS.md`).
  - **Lo único nuevo:** hoy el `client/` de un módulo es TypeScript con el DOM, sin framework (ADR-0052 §7). El del
    módulo `bpmn` dibuja un editor y suma `preact` y `@preact/signals`, los mismos que usa la aplicación. La tarea de
    dependencias amplía esa línea de `src/CONVENTIONS.md` y la regla de ESLint solo para `src/modules/bpmn/client/`.
- **API del editor:** `<BpmnCanvas model mode="view" | "edit" texts onChange ref />`. El `ref` da `undo`, `redo`,
  `canUndo`, `zoom`, `fit`, `startCreate(kind)`, `addLane`, `load(xml)`, `exportSvg` y `exportPng`.
  - La pantalla de la aplicación dibuja todo lo de alrededor con las piezas del kit: «Guardar», deshacer, acercar, «Agregar» y
    sus hojas.
  - El editor dibuja el lienzo, la caja de nombre y los botones junto al elemento elegido.
- **Lo que pone Ferrebress:**
  - `src/shared/processes/permissions.ts`;
  - `src/backend/processes/` (las rutas de §4, que leen los números de RF-PN-13 y llaman al módulo en su
    transacción);
  - `src/frontend/features/processes/` y `app/routes/processes.ts` (`lazy`);
  - el CSS que llena `--bpmn-*` con sus tokens;
  - los textos en castellano;
  - sus tipos de acción y la declaración de su tabla para la auditoría (§8).

### 2. Lectura y escritura del XML (`readBpmn`, `writeBpmn`)
- **El modelo** (`BpmnModel`) es lo que se dibuja:
  - nodos (`start`, `end`, `task`, `exclusive`, `parallel`), cada uno con id, nombre, caja y posición del nombre;
  - flechas de secuencia, cada una con origen, destino, nombre y puntos;
  - `participants` (una **lista**, hoy con tope 1), cada uno con sus carriles en orden y su alto;
  - anotaciones, cada una con su asociación.
  - Un nodo pertenece al carril que contiene su centro.
- **`writeBpmn`** escribe siempre lo mismo para el mismo modelo:
  - `definitions` con `targetNamespace`, `exporter="<host>"`;
  - `collaboration` y `participant` si hay participante; `process` con `laneSet` y sus `flowNodeRef`;
  - los elementos con sus `incoming` y `outgoing`;
  - `BPMNDiagram`, `BPMNPlane`, `BPMNShape` (con `isHorizontal`), `BPMNEdge` con sus `waypoint` y `BPMNLabel`;
  - solo los espacios de nombres BPMN 2.0 MODEL, BPMNDI, DC y DI.
  - Lo abren Camunda Modeler, bpmn.io y otros programas que leen BPMN 2.0 con DI.
- **`readBpmn`** recorre el XML con `saxen` y arma el modelo, elemento por elemento:
  - **acepta** los elementos de RF-PN-03, con sus atributos;
  - **convierte** `userTask`, `manualTask`, `serviceTask`, `scriptTask`, `sendTask`, `receiveTask` y
    `businessRuleTask` en `task` (aviso);
  - **quita** `documentation`, `conditionExpression`, `extensionElements`, los atributos de otros espacios de nombres
    y los colores (aviso);
  - **rechaza** cualquier otro elemento del espacio BPMN (`unsupported_elements`, con el nombre en palabras y cuántos
    hay: «evento de tiempo (2)»).
  - Los puntos de una flecha que vienen en el archivo se conservan hasta que se mueve uno de sus extremos.
  - Los ids se conservan si son válidos (NCName, ≤ 64); si no, se generan nuevos.
- **El mismo código** corre en el navegador (al traer un archivo, para avisar antes de mandar) y en el servidor (al
  guardar, que es el que vale). El editor nunca guarda un texto que no escribió `writeBpmn`.

### 3. El editor
- **Dibujo:** un `<svg>` con un `<g>` por elemento; las formas y medidas son las de la norma (tarea 100 × 80 con
  esquinas redondeadas, evento ⌀ 36, compuerta 50 × 50, participante con su franja de nombre a la izquierda). Los
  nombres son nodos de texto: el texto nunca es HTML.
- **Flechas:** `routeFlow` calcula una ruta en ángulo recto entre las dos cajas, eligiendo los lados que la acortan;
  se recalcula al mover un extremo. No se doblan a mano (RF-PN-04).
- **Reglas** (`connectionRules`): lo que la norma permite dentro del conjunto.
  - Al inicio no llega ninguna flecha y del fin no sale ninguna.
  - Una compuerta puede quedar suelta, sin flechas, como cualquier otro elemento (RF-PN-05).
  - Las anotaciones se unen solo con asociaciones.
  - No se conecta un elemento consigo mismo.
  - Dentro de un participante, todo queda dentro de algún carril.
  - `checkModel` vuelve a mirar todo al guardar, en el servidor.
- **Deshacer:** cada cambio produce un modelo nuevo que comparte lo que no cambió. `editHistory` guarda la lista desde
  que se abrió el editor y deshace o rehace sin límite mientras esté abierto. El tamaño está acotado por el tope de
  elementos.
- **Copiar y pegar:** los elementos elegidos y las flechas entre ellos, corridos 20 px, con ids nuevos.
- **Celular (RF-PN-16):** `gestures` traduce los eventos de puntero.
  - Dos dedos acercan y alejan, alrededor del punto medio.
  - Un dedo sobre un elemento lo mueve; sobre el fondo, mueve el dibujo.
  - Un toque elige, y un doble toque escribe el nombre.
  - Los botones de `ElementPad` miden ≥ 44 px en el celular.
  - `appendNext` es el camino principal con el dedo.
  - La compu usa los mismos eventos, más la rueda para acercar.
- **Teclado y lector de pantalla (RF-PN-18):**
  - cada elemento es un `<g tabindex>` con `role="button"` y una `aria-label` que dice tipo, nombre, carril y lo que
    sigue;
  - Tab sigue el orden del proceso (desde los inicios, a lo ancho);
  - las flechas mueven 10 px, Enter abre el nombre y Supr borra;
  - Ctrl+Z, Ctrl+Y, Ctrl+C y Ctrl+V;
  - T, X, P y F agregan el siguiente (tarea, compuerta exclusiva, paralela, fin);
  - los cambios se anuncian en una región `aria-live`.
- **Aspecto (RF-PN-17):**
  - todo color, borde, letra y radio sale de `--bpmn-*`, que la aplicación llena con sus tokens, así la paleta y el
    modo cambian al momento;
  - las animaciones (aparecer, mover, elegir) siguen el ajuste de movimiento (ADR-0014);
  - no hay atributos `style` en HTML: la CSP no cambia.
- **Carga:** el editor y el visor son el mismo `BpmnCanvas` en dos modos, en un archivo aparte cargado con `import()`
  al abrir un diagrama. El service worker lo guarda como al resto del build.
- **Lo que no se guardó:** queda en la memoria de la pantalla. «Actualizar» (RF-GE-04) lo guarda en `sessionValue`
  y lo recupera, y «Salir» lo borra (RNF-29).

### 4. API (ADR-0028)
Todas bajo `/api/processes`, cada una con su `allow` como primer manejador:

| Pedido | Permiso | Qué hace |
|---|---|---|
| `GET /list` | `processes.view` | Los diagramas, sin XML |
| `GET /diagram/:id` | `processes.view` | Uno, con su XML |
| `GET /versions/:id`, `GET /version/:id/:version` | `processes.view` | Las versiones anteriores, o una con su XML |
| `POST /create` | `processes.edit` | `{ name, description }` → un diagrama con `emptyModel` |
| `POST /save?id=…&version=…` | `processes.edit` | El cuerpo es el XML (`application/vnd.bpmn+xml`, un tipo nuevo de `fileKinds` con el tope de RF-PN-13) → la versión nueva y los avisos |
| `POST /rename` | `processes.edit` | `{ id, version, name, description, read }`: `read` es el nombre y la descripción que leyó la pantalla; si cambiaron, 409 `diagram_changed` (S6 SRV-6) |
| `POST /restore` | `processes.edit` | `{ id, version, from }` |
| `POST /delete` | `processes.delete` | `{ id, version, read }`, con envío diferido y Deshacer (ADR-0027 §3); como al cambiar el nombre, si el nombre o la descripción leídos cambiaron, 409 `diagram_changed` (S6 SRV-6) |

- Cada escritura manda `processesChanged { id, by }` (by: el nombre de quien lo hizo, como lo muestra la lista) por el
  canal de eventos (ADR-0030) a quien tiene `processes.view`.
- Rechazos (`BpmnError`):
  - 400: `not_bpmn`, `unsupported_elements` (con la lista), `too_many_participants`, `too_many_lanes`, `nested_lanes`,
    `no_diagram_drawing`, `broken_diagram`, `doctype_not_allowed`;
  - 413: `diagram_too_large`, `too_many_elements`;
  - 409: `diagram_changed`, `diagram_name_taken`, `diagrams_space_full`, `too_many_diagrams` (S6 SRV-2);
  - 404: `diagram_not_found`.

### 5. Datos (ADR-0022: solo `text` e `integer`, estrictas, sin SQL crudo)
| Tabla | Columnas | Notas |
|---|---|---|
| `bpmn_diagram` | `id`, `name`, `name_key` (única), `description`, `xml`, `xml_bytes`, `xml_sha256`, `elements`, `version`, `created_at`, `updated_at`, `updated_by` | `name_key`: minúsculas sin acentos; `updated_by` sin clave foránea (los usuarios son de la aplicación); se muestra: es dato del negocio |
| `bpmn_diagram_version` | `diagram_id`, `version`, `xml`, `xml_bytes`, `saved_at`, `saved_by` | Clave (`diagram_id`, `version`); solo las anteriores |

- **Guardar** corre en la transacción de la aplicación:
  1. `readBpmn`, `checkModel` y `writeBpmn`;
  2. el lugar total: suma de `xml_bytes`, más lo nuevo, menos lo que se borra;
  3. pasa la actual a versiones;
  4. actualiza solo si `version` es la leída (si no, 409);
  5. borra las versiones que sobran.
- **Borrar** borra el diagrama y sus versiones juntos. Lo borrado vuelve solo con una copia (ADR-0048).
- **Tamaño:** 30 diagramas de 30 KB con 20 versiones ocupan ≈ 19 MB, una vez. El tope total acota lo peor (RNF-27).

### 6. Revisión de lo que llega (RF-PN-19, ADR-0043 §5)
En este orden; corta en el primer problema:
1. **Tamaño** ≤ el máximo de RF-PN-13 (el cuerpo ya viene cortado).
2. UTF-8 válido. **Sin `<!DOCTYPE`, `<!ENTITY` ni instrucciones de proceso** (salvo la declaración `<?xml`): se
   rechaza antes de leer, y también si `saxen` las encuentra. `saxen` no resuelve entidades externas ni expande
   entidades propias; con el rechazo previo, no hay XXE ni «billion laughs».
3. **Profundidad ≤ 8 y texto ≤ 1000 letras por nodo:** el lector conoce el anidamiento de cada elemento y rechaza
   otro. Antes de leer, también ninguna etiqueta de más de 16 KB y no más de 50 declaraciones de espacios de nombres
   en todo el archivo (`broken_diagram`): `saxen` las leería despacio (S6 SRV-3).
4. Raíz `definitions` de BPMN 2.0 (`not_bpmn`); los elementos y conversiones de §2 (`unsupported_elements`).
5. `checkModel`:
   - referencias resueltas, ids únicos (`broken_diagram`);
   - cada elemento dibujado (`no_diagram_drawing`);
   - un participante como mucho, sin carriles anidados, con 50 carriles como mucho (`too_many_lanes`, S6 SRV-1);
   - coordenadas y medidas dentro de ±1.000.000, y un participante con carriles más ancho que su franja de nombre
     (S6 SRV-4);
   - reglas de conexión;
   - **elementos** ≤ el máximo de RF-PN-13.
6. **Se guarda lo que escribe `writeBpmn`**, nunca el texto recibido, y solo si se vuelve a leer bien (S6 SRV-4). Al
   guardar, la existencia y la versión se miran antes de leer el archivo (S6 SRV-1), y un dibujo igual al actual (la
   misma huella) no crea versión (S6 SRV-7).

Las imágenes se arman en el dispositivo y se bajan con un `blob:`: el servidor nunca recibe ni sirve un SVG.

**Archivos de prueba malos** (`fixtures/`):
- con `DOCTYPE` y entidad externa, y con entidades anidadas;
- más grande que el tope, y con más elementos que el tope;
- muy anidado;
- sin dibujo, con referencias rotas y con ids repetidos;
- de otro XML;
- con un evento de tiempo y un subproceso (se rechaza, con la lista);
- con tareas de usuario (pasan a tareas);
- con `<script>` y HTML dentro de un nombre (queda como texto);
- con extensiones y colores de otro programa (se quitan);
- con dos participantes y con carriles anidados.

### 7. Permisos y números
- **Permisos:** los tres de RF-PN-12. Ninguno es exclusivo ni pide confirmar, y ninguno está en el rol Administrador
  al empezar: los da el SuperAdministrador desde Roles (RF-US-32).
- **Números (RF-PN-13):**
  - Las versiones anteriores que se guardan viven en la tabla de parámetros («Parámetros», con su mínimo y su máximo);
    el módulo trae su inicial y sus límites, y `clampBpmnLimits` recorta un valor fuera de rango.
  - Los cuatro de seguridad (tamaño, elementos, lugar total y cantidad de diagramas, S6 SRV-2) no se editan desde
    Administración
    ([ADR-0049](0049-secretos-y-numeros-desde-administracion.md) §6): la aplicación los lee del archivo de
    configuración de seguridad y se los pasa al módulo.

- **Riesgo aceptado (S6 SRV-7, el responsable, «Acepto el riesgo»):** quien tiene «Cambiar procesos» puede guardar a
  propósito dibujos distintos una y otra vez hasta que las versiones anteriores que se guardan (RF-PN-13) ya no tengan
  el dibujo que había, sin tener «Borrar procesos». Se acepta porque el registro dice quién lo hizo y cuándo
  (ADR-0050), y el dibujo vuelve desde una copia de seguridad (ADR-0048). El caso sin querer (tocar «Guardar» varias
  veces) no pasa: un dibujo igual al actual no crea versión.

### 8. Auditoría y copias
- **Auditoría** (ADR-0050): cada ruta que escribe lleva su línea después de `allow`. Por ejemplo,
  `.post("/save", allow("processes.edit"), audit("processes.saved", { edits: ["bpmn_diagram"] }), save)`. El
  módulo no sabe nada del registro: lo pone la aplicación.
  - **Tipos de acción** (`src/shared/processes/auditTypes.ts`), con su texto, grupo «Procesos» e ícono:
    `processes.created`, `processes.saved`, `processes.renamed`, `processes.restored` y `processes.deleted` (tono
    `destructive`). «Guardar el mío como copia» es un `processes.created`.
  - **Tabla** (`src/backend/processes/auditTables.ts`): `bpmn_diagram`, con clave `id`, sus campos en palabras, el
    diagrama como destino e `ignore: ["xml"]`. Queda el antes y el después de `name`, `description`, `version`,
    `xml_bytes`, `xml_sha256` y `elements`, sin copiar el XML. Las versiones no van en `edits`: son derivadas, y
    `saveDiagramXml` las cuenta en `auditSummary` (`{ counts: { versionsRemoved } }`), desde la ruta de Ferrebress.
- **Copias** ([ADR-0048](0048-copias-de-seguridad-en-google-drive.md)): las dos tablas van en cada copia, y nada del
  módulo queda en `data/files/`.

### 9. Pruebas (ADR-0046)
- **Del módulo, sin la aplicación** (Vitest, Node, con sus `fixtures/`), con 100 % de cobertura de sus `.ts`:
  - `readBpmn` con cada archivo bueno y malo;
  - ida y vuelta (`readBpmn(writeBpmn(m))` da `m`);
  - `checkModel` y `connectionRules`;
  - cada regla del editor: `routeFlow`, `appendNext`, carriles, `editHistory`, `hitTest`, `viewport`, `gestures` con
    eventos inventados, `keyboardMap` y `labelLayout`;
  - las operaciones del servidor (versión, rechazos, lugar total, versiones de más).
- **Componentes `.tsx` del editor:** se cubren como las pantallas, con las pruebas de punta a punta y las visuales de
  la aplicación.
- **De la aplicación:**
  - los permisos coinciden con permisos.md;
  - cada ruta tiene su `allow`, y quien no tiene el permiso recibe 403;
  - de punta a punta (`tests/e2e/`): crear, dibujar con «Agregar» y con el siguiente, carriles, guardar, el
    conflicto, traer archivos de `fixtures/` (también uno exportado por otro programa), bajar, versiones y borrar con
    Deshacer; en el celular, con toques y dos dedos; con el teclado solo;
  - visuales de la lista, el visor y el editor, en los dos modos;
  - un archivo bajado se vuelve a leer igual.

### 10. Rendimiento
- **Navegador:** `js.bpmnEditor` < 40 KB gzip, medido por `pnpm size` (se suma al chequeo). Dibuja 1000 elementos sin
  trabarse en el celular; la primera tarea lo mide.
- **Servidor:** `saxen` y el mapeo propio leen 512 KB en pocos milisegundos (supuesto `bpmn.checkMs` < 50 ms; se
  revisa si pasa de 200 ms, leyéndolo aparte como las planillas). Corre solo al guardar; en reposo no corre nada.

### 11. Orden de construcción (para el plan, tareas aproximadas)
1. `shared/`: modelo, `readBpmn`, `writeBpmn`, `checkModel`, reglas y archivos de prueba.
2. `server/`, migraciones, permisos, rutas y números.
3. Reglas del editor: rutas de flechas, ubicación del siguiente, carriles, deshacer, copiar y pegar.
4. Diseño de las pantallas con capturas (aprobación del responsable, Constitución 2.4.2).
5. `BpmnCanvas` y figuras: dibujo, elegir, mover, conectar, nombres.
6. Celular: gestos y botones grandes.
7. Teclado y lector de pantalla.
8. Pantallas de Ferrebress: lista, visor, editor, versiones, bajar y traer.
9. Pruebas de punta a punta y visuales.
10. Dependencias y reglas (`saxen`, ESLint, `src/CONVENTIONS.md`, `TERCEROS.md`) y el README del módulo.

Ninguna toca lo que construyen las copias o la auditoría, salvo las líneas `audit(…)`, los tipos de acción y la
declaración de la tabla, que se suman cuando la auditoría exista.

## Lo que falta para BPMN 2.0 completo
Lista de referencia, no plan. **Esfuerzo:** chico (una tarea), mediano (dos o tres) o grande (más). **Lugar:** si el
diseño deja agregarlo sin rehacer lo hecho.

| Familia | Qué falta | Esfuerzo | Lugar |
|---|---|---|---|
| Tipos de tarea | De usuario, de servicio, de script, de envío, de recepción, manual, de regla de negocio (un ícono en la esquina) | Chico | Sí: un tipo más en `NodeKind` y en el lector; deja de hacer falta convertirlas |
| Eventos con definición | Tiempo, mensaje, señal, error, escalamiento, compensación, condicional, enlace, terminación, en inicio y fin | Mediano | Sí: el evento suma su definición; un ícono por definición y sus reglas |
| Eventos intermedios | De captura y de lanzamiento, en el medio de una secuencia | Chico (después de los anteriores) | Sí: otro tipo de nodo |
| Eventos de borde | Pegados al borde de una tarea, que se mueven con ella, con o sin interrupción | Mediano | Casi: `moveElements` aprende a mover lo pegado; el modelo suma `attachedTo` |
| Otras compuertas | Inclusiva, compleja, basada en eventos | Chico (la basada en eventos, mediano por sus reglas) | Sí: tipo, ícono y reglas |
| Subprocesos | Contraído y expandido (con elementos adentro), de evento, de transacción | Grande | No del todo: el proceso hoy es plano; meter elementos dentro de otro cambia mover, elegir, `hitTest` y el DI (un plano por subproceso contraído) |
| Actividad de llamada | Una tarea que llama a otro proceso (`calledElement`) | Chico | Sí; elegir el proceso llamado entre los diagramas es de la aplicación |
| Datos | Objeto de datos (y su referencia), almacén de datos, entrada y salida, asociaciones de datos | Mediano | Sí: nodos fuera del flujo, como las anotaciones, con sus propias flechas |
| Varios participantes | Más de un participante y flujos de mensajes entre ellos, participante cerrado (caja negra) | Mediano | Sí: `participants` ya es una lista con tope 1; faltan las reglas de mensaje y que cada participante tenga su proceso |
| Grupos | Marco punteado con categoría | Chico | Sí: un artefacto más |
| Marcadores | Repetición, multiinstancia (en serie y en paralelo), compensación, ad hoc | Chico | Sí: una marca en la figura y un atributo |
| Flechas | Doblar a mano, condiciones, flujo por defecto | Chico a mediano | Sí: los puntos ya se guardan; falta editarlos |
| Propiedades | Documentación y atributos por elemento (un panel) | Mediano | Sí: el modelo suma campos y el lector deja de quitarlos |
| Otros diagramas | Coreografía y conversación | Grande | No: otras figuras, otro DI y otras reglas; sería otro editor sobre el mismo `shared/` |
| Reglas de la norma | Todas las restricciones de la especificación (no solo las de conexión), con avisos al dibujar | Mediano | Sí: `checkModel` crece por familia |
| Ejecución | Datos de ejecución: expresiones, definiciones de ítems, interfaces, mensajes | Grande | Sí para guardarlos; pide un panel de propiedades y no tiene uso sin un motor |

- **Clases de conformidad** (BPMN 2.0, §2: *Process Modeling Conformance*):
  - **el conjunto básico cubre una parte de la clase Descriptiva**, sin llegar a ella;
  - **Descriptiva entera** pide además: tareas de usuario y de servicio; inicio de mensaje y de tiempo; fin de mensaje
    y de terminación; subproceso contraído y expandido; actividad de llamada; objeto y almacén de datos con sus
    asociaciones; varios participantes con flujos de mensajes; grupo; documentación. Son las filas de tareas,
    eventos, subprocesos, actividad de llamada, datos, participantes, grupos y propiedades;
  - **Analítica** suma el resto de los eventos, las compuertas, los marcadores, los eventos de borde y los
    subprocesos de evento;
  - **Ejecutable común** suma los datos de ejecución;
  - **Completa** es todo, con coreografía y conversación.
- El README del módulo lleva esta misma lista (en inglés), para que el agente de otro proyecto sepa qué le falta
  antes de copiarlo.

## Justificación
- **Seguridad (1):**
  - el lector conoce solo lo que dibuja: rechaza lo demás, sin `DOCTYPE` ni entidades, con topes de tamaño,
    profundidad, elementos y lugar total;
  - se guarda solo lo que escribe `writeBpmn`, y el servidor nunca sirve SVG;
  - los permisos se verifican en cada ruta;
  - los números de seguridad no se editan desde Administración;
  - los diagramas van en las copias;
  - nadie pisa un cambio sin aviso.
- **Batería y datos (2):** un archivo de < 40 KB, bajado una vez por versión; abrir un diagrama trae solo su XML. Los
  cambios de otros llegan por el canal que ya existe.
- **Velocidad (3):** el dibujo es SVG de Preact, sin capas intermedias. Los gestos van con eventos de puntero.
- **Agentes (4):**
  - una carpeta con su README;
  - reglas puras en archivos chicos, con sus pruebas;
  - una tabla de reglas de conexión y un lector de XML con un caso por elemento;
  - sin inyección de dependencias ni eventos implícitos;
  - una sola regla de dependencias ampliada (Preact en el `client/` de este módulo).
- **Disco, memoria, CPU (5–7):** dos tablas acotadas por un tope total; nada en memoria entre pedidos; la lectura
  corre solo al guardar.
- **KISS:** se construye solo lo de RF-PN-03, y el modelo deja lugar para crecer por familias.

## Lo que se pierde
- Unas 10 tareas de construcción, contra integrar una librería hecha. La interacción tendrá menos pulido que un
  editor maduro hasta que el uso lo ajuste.
- Solo lo básico de la norma: un archivo de otro programa con otros elementos no se puede traer hasta sacarlos, y las
  tareas de otro tipo pierden su tipo al traerlas.
- Las flechas no se doblan a mano: las rutas automáticas a veces cruzan elementos en diagramas apretados, y las
  dobladas en otro programa se redibujan al mover un extremo.
- Traer un archivo quita sus datos propios (propiedades, colores, condiciones, descripciones).
- Sin mezcla de cambios ni papelera.
- Los nombres que escribe la gente son texto libre: no los alcanza la supresión de datos personales.
- La interacción en pantalla (`.tsx`) depende de las pruebas de punta a punta, no de las unitarias.

## Se revisa si
`js.bpmnEditor` pasa de 40 KB o `bpmn.checkMs` de 200 ms; el responsable pide elementos de «Lo que falta para BPMN
2.0 completo»; o un segundo proyecto usa el módulo y necesita algo que no trae.

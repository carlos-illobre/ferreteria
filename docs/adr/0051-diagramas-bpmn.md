# ADR-0051 — Diagramas BPMN: módulo reutilizable `src/modules/bpmn/` sobre bpmn-js, con el XML en la base

- **Estado:** Propuesto
- **Fecha:** 2026-12-20
- **Requerimientos relacionados:** RF-PN-01 a RF-PN-20, CU-22; RF-US-15, RF-US-29, RF-CF-03, RF-GE-02, RF-GE-04;
  RNF-06, RNF-08, RNF-09, RNF-12, RNF-13, RNF-15, RNF-20, RNF-26, RNF-27, RNF-30; ADR-0006, ADR-0022, ADR-0026,
  ADR-0027, ADR-0028, ADR-0030, ADR-0036, ADR-0043, ADR-0046, ADR-0047; ADR-0048, ADR-0049 y ADR-0050 (propuestos)

## Contexto
- El responsable pide una pantalla para crear, editar y borrar diagramas BPMN de los procesos del negocio, con los
  elementos estándar, **separada del producto** para que otro proyecto la tome como base (Constitución 12.8), como
  `src/modules/access/` (ADR-0047). Prioridad media, sin dependencias.
- El celular tiene todo lo que tiene la compu (Constitución 2.1.3, RNF-06), y la vista de la compu manda.
- Hechos que obligan:
  - **Primera carga** < 100 KB gzip de JS (RNF-12, `pnpm size`, `tools/bundle-size/check.mjs`): mide solo lo que
    `index.html` carga de entrada; cada pantalla ya se carga aparte (`lazy` en `app/routes/`).
  - **Service worker** (ADR-0036): guarda en caché **todos** los archivos del build, con nombre con hash y
    `Cache-Control: immutable`; un archivo que no cambia no se vuelve a bajar. No hay modo sin conexión (RNF-15): la
    pantalla abre del caché y pide sus datos al servidor.
  - **CSP** `script-src 'self' 'wasm-unsafe-eval'; style-src 'self'` (`deploy/site.caddy`): sin `eval` ni estilos
    escritos como atributo en HTML.
  - **Cuerpos** ≤ 100 KB, salvo un archivo declarado con sesión, con el tope de su tipo (`requestBodyLimit.ts`).
  - **Copias de seguridad solo de la base** (ADR-0048, propuesto): lo que vive en `data/files/` no se copia.
  - **Auditoría** en la conexión de la base (ADR-0050, propuesto): guarda antes y después de cada columna que cambia,
    según la política que la aplicación declara por tabla.
  - Dependencias con versión exacta y licencia revisada (ADR-0043 §7, Constitución 8.6); el repositorio es 0BSD.
- Tamaño esperado: un elemento BPMN con su dibujo ocupa unos 0,5 KB de XML; un proceso del local tiene 20 a 60
  elementos (10 a 30 KB). La primera tarea lo mide con los diagramas de prueba.

## Alternativas consideradas
Medidas sobre los paquetes publicados en npm a 2026-12-20 (gzip -9 de los archivos ya minificados).

| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Librería | **bpmn-js 18.33 (bpmn.io, Camunda)** | Editor BPMN 2.0 completo y mantenido; importa y exporta el XML estándar con DI; exporta SVG; reglas de la norma (qué se conecta con qué); deshacer, copiar y pegar, atajos, búsqueda; colores y textos configurables; sin dependencia de un framework | Licencia con marca visible (abajo); editor 161 KB gzip + 7 KB de CSS + 13 KB de letra de íconos; poco táctil; sin lector de pantalla; trae su propio Preact 10 adentro (≈ 5 KB) |
| | bpmn-visualization (Apache 2.0) | Liviano, licencia sin condiciones | **Solo muestra**: no edita; usa mxGraph, abandonado |
| | Librería genérica de diagramas (maxGraph, Apache 2.0; JointJS, MPL 2.0; React Flow, MIT y React) con BPMN propio | Aspecto a medida | Hay que escribir las figuras, las reglas de la norma, el XML con DI y la importación: meses de trabajo y errores de norma; JointJS trae BPMN solo en su versión paga; React Flow pide React |
| | GoJS | Muy completo | Licencia comercial paga (su paquete remite a su `license.html`) |
| | Editor propio en SVG con Preact | Sin dependencias, aspecto propio | El mismo trabajo que el anterior, sin la base |
| Celular | **El mismo editor, adaptado al dedo** (gestos propios de dos dedos, «Agregar» en una hoja, botones grandes, agregar el siguiente ya conectado) | Paridad completa (2.1.3); un solo editor | Conectar y doblar flechas con el dedo es incómodo; los gestos son código propio |
| | En el celular, solo ver y bajar | Simple | Rompe la paridad: pide una excepción del responsable (2.1.3) |
| | En el celular, una lista de pasos que arma el dibujo sola (bpmn-auto-layout, MIT) | Cómodo con el dedo | Otra forma de editar; el armado automático pierde la ubicación a mano y no hace participantes |
| Dónde se guarda | **XML en la base** | Entra en las copias (ADR-0048); una transacción con su versión y su registro | La base crece con cada versión (acotado, §5) |
| | Archivo en `data/files/` (ADR-0026) | La base no crece | Las copias no lo llevan: un servidor perdido pierde los diagramas |
| Dos personas | **Versión del diagrama: se guarda solo si nadie guardó antes** (como los roles, ADR-0047) | Nadie pisa sin saberlo; una condición en el `update` | La segunda persona elige: copia o descartar |
| | Mezclar los cambios | Nadie pierde nada | Mezclar XML de diagramas es frágil y caro |
| | Bloquear mientras se edita | Nadie choca | Bloqueos colgados; temporizadores para soltarlos (RNF-28) |
| Revisión del XML | **En el servidor con bpmn-moddle, y se guarda lo que el servidor vuelve a escribir** | El servidor decide; lo guardado es siempre BPMN limpio; misma lectura que el editor | Una dependencia del servidor; leer 512 KB cuesta CPU (§10) |
| | Solo en el navegador | Nada en el servidor | Cualquiera con sesión manda lo que quiere (ADR-0043) |

## Decisión

### 1. Módulo reutilizable
`src/modules/bpmn/` no sabe nada de Ferrebress, como `src/modules/access/` (ADR-0047 §1):
```
src/modules/bpmn/
  README.md               for the AI agent of ANOTHER project (English): what it does, how to adopt it, what the
                          host provides (permissions, limits, look, texts, routes), the tables, the tests it must have
  shared/                 plain TypeScript (valibot only)
    types.ts              DiagramSummary, Diagram, DiagramVersion, BpmnLimits, BpmnRefusalCode
    bpmnLimits.ts         defaultBpmnLimits, bpmnLimitBounds (min/max of each number, fixed here), clampBpmnLimits
    diagramSchemas.ts     diagramDraftSchema (name ≤ 80, description ≤ 300), diagramRefSchema ({ id, version })
    emptyDiagram.ts       emptyDiagram(name): the XML of a new diagram (one start event, with its DI)
    paletteKinds.ts       the element kinds offered on sight (RF-PN-03), for the host's «Agregar»
  server/                 kysely and bpmn-moddle; only the host's backend imports it
    tables.ts             BpmnTables (Kysely types), BpmnMigration
    checkDiagramXml.ts    checkDiagramXml(xml, limits) → { xml, bytes, elements, sha256, removed } or BpmnError
    listDiagrams.ts readDiagram.ts listVersions.ts readVersion.ts
    createDiagram.ts saveDiagramXml.ts renameDiagram.ts restoreVersion.ts deleteDiagram.ts
                          (the writes take the host's open transaction, the limits, the actor id and the clock)
    bpmnError.ts          BpmnError(status, refusal): { code, message }
    bpmnFixtures.ts       the module's own test helpers (in-memory SQLite)
  migrations/<yyyymmddhhmm>_bpmn_<what>.ts
  client/                 plain TypeScript for the browser (bpmn-js); no Preact: the host draws its screens
    mountViewer.ts        mountViewer(container, { xml, look }) → ViewerHandle (zoom, fit, destroy)
    mountEditor.ts        mountEditor(container, { xml, look, texts, onChange }) → EditorHandle (xml, load, undo,
                          redo, canUndo, zoom, fit, startCreate(kind, event), appendAfter(kind), exportSvg,
                          exportPng, destroy)
    touchGestures.ts      two fingers zoom and pan; one finger on the background pans (the canvas has no gestures)
    bpmnTexts.ts          the keys bpmn-js translates, and bpmnTextsEs (Spanish), for its translate service
    bpmnLook.css          every color and size of the canvas through --bpmn-* variables
    diagramImage.ts       SVG → PNG on a canvas, at 2× and light colors
  fixtures/               .bpmn files for its tests and the host's: the descriptive set, pools and lanes, every
                          event kind, a collapsed subprocess, and the bad ones (§6)
```
- **Dependencias del módulo:** `shared/` solo sí mismo y `valibot`; `server/` sí mismo, `shared/`, `kysely` (sin
  `sql`) y `bpmn-moddle`; `client/` sí mismo, `shared/` y `bpmn-js` (con `diagram-js`). Nunca `@backend`, `@shared`,
  `@frontend` ni otro `src/modules/*`. El frontend de la aplicación importa `client/` y `shared/`; el backend,
  `server/` y `shared/`. Se amplía la regla de ESLint y `src/CONVENTIONS.md` (hoy un módulo no tiene `client/`).
- **Lo que pone la aplicación (Ferrebress):**
  - `src/shared/processes/permissions.ts` (los tres permisos de RF-PN-12);
  - `src/backend/processes/` (las rutas de §4, cada una con su `allow`, que leen los números de Administración y
    llaman al módulo dentro de su transacción);
  - `src/frontend/features/processes/` (las pantallas, con `lib/ui`, que montan el visor o el editor);
  - `app/routes/processes.ts` (`lazy`);
  - el archivo de CSS que da a las variables `--bpmn-*` los tokens de la aplicación;
  - los números en Administración;
  - la política de auditoría de sus dos tablas (§8).

### 2. Librería: bpmn-js, y lo que pide su licencia
- `bpmn-js` 18.33.1 en el navegador y `bpmn-moddle` 10.4.0 en el servidor, con versión exacta. Licencias revisadas en
  su fuente oficial (el `LICENSE` del paquete publicado, igual al del repositorio `bpmn-io/bpmn-js` y a la página de
  licencia de bpmn.io):
  - **bpmn-js:** MIT con una condición agregada: *«The source code responsible for displaying the bpmn.io project
    watermark that links back to https://bpmn.io as part of rendered diagrams MUST NOT be removed or changed. When this
    software is being used in a website or application, the watermark must stay fully visible and not visually
    overlapped by other elements.»* Es decir:
    - el editor y el visor muestran el **logo de bpmn.io** abajo a la derecha del dibujo (15 px de los bordes), que
      abre un recuadro con un enlace a bpmn.io;
    - no se puede sacar, cambiar ni tapar.
    - No pide pagar, avisar ni mostrarlo en lo que se baja: el SVG y el PNG que se bajan no lo llevan, porque no forman
      parte de la aplicación.
    - La página oficial no ofrece una licencia sin marca; si se quisiera, habría que preguntarle a Camunda.
  - **diagram-js, bpmn-moddle, moddle, moddle-xml, saxen, diagram-js-direct-editing, min-dash, min-dom, tiny-svg,
    didi, ids, object-refs, path-intersection, @bpmn-io/diagram-js-ui, htm, Preact 10:** MIT, sin condiciones más
    que el aviso.
  - **Consecuencia:** la condición sigue al módulo. `TERCEROS.md` lo lista con «La marca de bpmn.io queda visible»;
    el README del módulo lo dice primero, para que otro proyecto lo sepa antes de copiarlo. Las pantallas reservan
    esa esquina: ningún botón flotante, hoja ni barra la tapa.
- **Preact 11:** bpmn-js no usa el framework de la aplicación: el módulo lo monta en un `div` (`mountEditor`) y la
  pantalla lo desmonta al salir. Su menú emergente y su búsqueda usan un Preact 10 propio, que pnpm instala aparte y
  que va solo en el archivo del editor; no se unifica con el de la aplicación (alias o `dedupe` lo romperían).
- **CSP:** bpmn-js aplica estilos por el DOM (permitido con `style-src 'self'`) y no usa `eval`. Solo los íconos de
  alinear y distribuir traen `style="…"` en su HTML: esos dos módulos no se cargan (no hacen falta). La CSP no
  cambia.

### 3. En el navegador
- **Carga:** el visor (`NavigatedViewer`, ≈ 55 KB gzip) y el editor (`Modeler`, ≈ 161 KB) se cargan con `import()` al
  abrir un diagrama; las partes comunes quedan en un archivo compartido. La primera carga no cambia: si alguien lo
  importara de entrada, `pnpm size` fallaría. El service worker los guarda como al resto del build (ADR-0036): cada
  dispositivo baja ≈ 190 KB una vez por versión de la librería, aunque no abra Procesos (RNF-13: < 100 MB por mes);
  no se cambia el service worker.
- **Aspecto (RF-PN-17):**
  - el dibujo toma sus colores de variables CSS: los colores por defecto de bpmn-js se configuran como
    `var(--bpmn-shape-fill)`, `var(--bpmn-stroke)`, `var(--bpmn-label)`, y `bpmnLook.css` da las ≈ 100 variables de
    diagram-js (selección, menú, búsqueda, manijas);
  - la aplicación las llena con sus tokens en un solo archivo, así la paleta y el modo cambian al momento, sin volver
    a abrir el diagrama;
  - la letra de los nombres es la de la aplicación;
  - las formas son las de la norma y los íconos de elementos, los de bpmn.io (son la notación).
  - **Límite:** la caja de herramientas propia de bpmn-js (paleta y botones junto al elemento) se restyla, pero no se
    rearma; por eso la paleta de bpmn-js **no se usa**: «Agregar», «Guardar», deshacer, acercar y bajar son botones
    de la aplicación (`lib/ui`) que llaman al `EditorHandle`. Los botones junto al elemento elegido (agregar el
    siguiente, cambiar el tipo, borrar) quedan de bpmn-js, con el aspecto de la aplicación.
- **Celular (RF-PN-16):**
  - el editor ocupa la pantalla entera;
  - `touchGestures.ts` agrega dos dedos para acercar y mover y un dedo en el fondo para mover (diagram-js maneja el
    arrastre táctil de elementos, pero no gestos del lienzo);
  - los botones junto al elemento elegido miden ≥ 40 px;
  - «Agregar» es una hoja con los elementos de RF-PN-03: tocar uno y después el lugar lo pone, y `appendAfter` agrega
    el siguiente ya conectado y ubicado (lo más cómodo con el dedo).
  - El diseño de las pantallas de la compu y del celular es una tarea del plan, con sus capturas (Constitución 2.4.2).
- **Teclado y accesibilidad:**
  - en la compu, los atajos de bpmn-js con el dibujo enfocado: Ctrl+Z y Ctrl+Y, Ctrl+C y Ctrl+V, Supr, flechas para
    mover, E para escribir el nombre, R para cambiar el tipo, Ctrl+F para buscar un elemento, Ctrl+A;
  - los botones de alrededor son los de la aplicación, con su foco y sus nombres;
  - el dibujo en sí no lo lee un lector de pantalla: RNF-09 pide lo que tiene la interfaz aprobada (contraste,
    tamaños, movimiento reducido), y eso se cumple; bpmn-js casi no anima.
- **Textos:** el módulo trae las claves que traduce bpmn-js y su versión en castellano (`bpmnTextsEs`); otro proyecto
  pasa las suyas.
- **Lo que no se guardó:** queda en la memoria de la pantalla; «Actualizar» (RF-GE-04) lo guarda en `sessionValue` y
  lo recupera, como la venta en curso; «Salir» lo borra (RNF-29).

### 4. API (ADR-0028)
Todas bajo `/api/processes`, con su `allow` como primer manejador:

| Pedido | Permiso | Qué hace |
|---|---|---|
| `GET /list` | `processes.view` | Los diagramas, sin XML: id, nombre, descripción, versión, quién y cuándo |
| `GET /diagram/:id` | `processes.view` | Uno, con su XML |
| `GET /versions/:id`, `GET /version/:id/:version` | `processes.view` | Las versiones anteriores; una, con su XML |
| `POST /create` | `processes.edit` | `{ name, description }` → el diagrama con `emptyDiagram` |
| `POST /save?id=…&version=…` | `processes.edit` | El cuerpo es el XML (`Content-Type: application/vnd.bpmn+xml`, un tipo de archivo nuevo de `fileKinds`, con el tope del número de Administración en vez de 100 KB) → la versión nueva |
| `POST /rename` | `processes.edit` | `{ id, version, name, description }` |
| `POST /restore` | `processes.edit` | `{ id, version, from }`: guarda la versión `from` como nueva |
| `POST /delete` | `processes.delete` | `{ id, version }`, mandado con envío diferido y Deshacer (ADR-0027 §3) |

- Un guardado, un cambio de nombre, una vuelta atrás y un borrado mandan `processesChanged { id }` por el canal de
  eventos (ADR-0030) a quien tiene `processes.view`.
- Rechazos del módulo (`BpmnError`, que el manejador de errores de la aplicación responde como `AccessError`):
  - 400: `not_bpmn`, `no_diagram_drawing`, `broken_diagram`, `doctype_not_allowed`;
  - 413: `diagram_too_large`, `too_many_elements`;
  - 409: `diagram_changed`, `diagram_name_taken`, `diagrams_space_full`;
  - 404: `diagram_not_found`.

### 5. Datos (ADR-0022: solo `text` e `integer`, estrictas, sin SQL crudo)
| Tabla | Columnas | Notas |
|---|---|---|
| `bpmn_diagram` | `id`, `name`, `name_key` (única), `description`, `xml`, `xml_bytes`, `xml_sha256`, `elements`, `version`, `created_at`, `updated_at`, `updated_by` | `name_key`: minúsculas sin acentos; `updated_by`: id de la cuenta, sin clave foránea (la tabla de usuarios es de la aplicación); se muestra en la lista: es dato del negocio |
| `bpmn_diagram_version` | `diagram_id`, `version`, `xml`, `xml_bytes`, `saved_at`, `saved_by` | Clave (`diagram_id`, `version`); solo las anteriores |

- **Guardar** (`saveDiagramXml`), en la transacción de la aplicación:
  1. revisa el XML (§6);
  2. comprueba el lugar total: suma de `xml_bytes` de las dos tablas, más lo nuevo, menos lo que se va a borrar;
  3. copia la actual a `bpmn_diagram_version`;
  4. actualiza `bpmn_diagram` solo si `version` es la que leyó la pantalla (si no, 409 `diagram_changed`);
  5. borra las versiones que pasan el número de Administración.
- **Borrar** borra las versiones y el diagrama en la misma transacción. No hay papelera: lo borrado vuelve solo
  restaurando una copia (ADR-0048).
- **Tamaño:** 30 diagramas de 30 KB con 20 versiones son ≈ 19 MB, una vez; el tope total (50 MB al empezar) acota lo
  peor. Entra en RNF-27 (la base crece ≤ 10 MB por mes con el uso normal: se guarda pocas veces).

### 6. Revisión de lo que llega (RF-PN-18, ADR-0043 §5)
`checkDiagramXml`, en este orden, cortando en el primer problema:
1. **Tamaño** en bytes ≤ el número de Administración. El cuerpo ya viene cortado por `requestBodyLimit`.
2. UTF-8 válido; **sin `<!DOCTYPE` ni `<!ENTITY`**: se rechaza antes de leer (`doctype_not_allowed`). bpmn-moddle usa
   saxen, que no resuelve entidades externas ni expande entidades propias: con el rechazo previo no hay XXE ni
   «billion laughs» posible aunque eso cambie.
3. Lectura con `bpmn-moddle` (`fromXML`): la raíz es `bpmn:Definitions`; un error, una referencia sin resolver o un id
   repetido → `broken_diagram`; otra raíz → `not_bpmn`.
4. Tiene al menos un `BPMNDiagram` con su `BPMNPlane` y un dibujo para cada elemento que se ve (`no_diagram_drawing`).
5. **Elementos** (elementos de flujo, participantes, carriles, artefactos y formas del dibujo) ≤ el número de
   Administración.
6. **Se quita lo que no es BPMN, BPMNDI, DC ni DI:** atributos y elementos de otros espacios de nombres, `extensionElements`,
   colores. `removed` dice cuántos, para el aviso.
7. **Se vuelve a escribir** con `toXML`: lo que se guarda es lo que escribió el servidor, nunca el texto recibido.

Al traer un archivo, el navegador mira antes el tamaño y el `DOCTYPE` y lo abre con bpmn-js, que avisa si está roto
o no trae dibujo; la revisión que vale es la del servidor, al guardar. Los nombres se dibujan como nodos de texto de
SVG (`tiny-svg`), nunca como HTML. Las imágenes se arman en el dispositivo (`saveSVG` y un `canvas` para el PNG) y
se bajan con un `blob:`: el servidor nunca recibe ni sirve un SVG, así que no hay SVG con `<script>` que servir.

**Archivos de prueba malos** (en `fixtures/`): con `DOCTYPE` y entidad externa, con entidades anidadas, más grande
que el tope, con más elementos que el tope, sin dibujo, con referencias rotas, con ids repetidos, de otro tipo de
XML, con `<script>` y HTML dentro de un nombre (se guarda como texto), con extensiones de otro programa y colores (se
quitan).

### 7. Permisos y números
- Los tres permisos de RF-PN-12, en `src/shared/processes/permissions.ts`; ninguno es exclusivo ni pide confirmar;
  ninguno está en el rol Administrador al empezar: el SuperAdministrador los da desde Roles (RF-US-32).
- Los números de RF-PN-13 viven en la tabla de parámetros de la aplicación; el módulo trae los iniciales y los
  mínimos y máximos (`bpmnLimitBounds`) y recibe los valores en cada llamada; `clampBpmnLimits` los recorta por si la
  base trae uno fuera de rango. Los tres de seguridad siguen la regla de ADR-0049 §6 (propuesto): permiso exclusivo,
  confirmación y aviso por permiso; mientras ese ADR no esté aprobado, van con «Parámetros».

### 8. Auditoría y copias
- **Auditoría** (ADR-0050, propuesto): la conexión registra cada escritura sola; el permiso usado lo anota el `allow`
  de la ruta. La aplicación declara la política de las dos tablas:
  - `bpmn_diagram`: `full` con `ignore: ["xml"]`, así cada guardado deja el antes y después de `version`,
    `xml_bytes`, `xml_sha256`, `elements`, `name`, `description`, `updated_at`, sin copiar el XML;
  - `bpmn_diagram_version`: `ledger` (qué versión se agregó o se borró).
  - El contenido de cada versión que se guarda está en su tabla, y su huella en el registro.
- **Copias** (ADR-0048, propuesto): las dos tablas están en la base y van en cada copia; nada del módulo queda en
  `data/files/`.

### 9. Pruebas (ADR-0046)
- **Del módulo, sin la aplicación** (Vitest, SQLite en memoria, sus `fixtures/`):
  - `checkDiagramXml` con cada archivo bueno y malo;
  - cada operación con su versión, su rechazo y el borrado de versiones de más;
  - el lugar total;
  - `clampBpmnLimits`;
  - `emptyDiagram` (lo acepta `checkDiagramXml`);
  - las funciones puras de `client/` (gestos, imagen, textos), en Node.
- **`mountViewer.ts` y `mountEditor.ts`** solo llaman a bpmn-js, que necesita un navegador de verdad (medidas de SVG):
  no tienen prueba unitaria; los cubren las pruebas de punta a punta de la aplicación, como los `api.ts`, y la
  configuración de cobertura los nombra.
- **De la aplicación:**
  - sus permisos coinciden con permisos.md;
  - toda ruta tiene su `allow`;
  - quien no tiene el permiso recibe 403;
  - de punta a punta (`tests/e2e/`): crear, dibujar con «Agregar» y con el siguiente, guardar, el conflicto, traer un
    archivo de `fixtures/`, bajar, versiones y borrar con Deshacer;
  - en el celular, con toques;
  - pruebas visuales de la lista, el visor y el editor, en los dos modos.
- **Que la marca de bpmn.io se vea:** una prueba de punta a punta comprueba que `.bjs-powered-by` está visible y que
  ningún elemento de la pantalla la tapa (`elementFromPoint` en su centro), en la compu y en el celular.

### 10. Rendimiento
- **Servidor:** leer y volver a escribir 512 KB con bpmn-moddle, en el proceso, se estima en decenas de milisegundos y
  pocos MB de memoria, y pasa solo al guardar (pocas veces por día). Supuesto medido nuevo `bpmn.checkMs` (RF-PN-20):
  < 100 ms con 512 KB; si pasa de 300 ms, se revisa (leerlo aparte, como las planillas, RNF-30). En reposo no corre
  nada.
- **Dispositivo:** abrir un diagrama baja su XML (decenas de KB); el visor y el editor salen del caché.

### 11. Orden de construcción (para el plan)
1. Módulo: `shared/`, `server/`, migraciones y `fixtures/` con sus pruebas.
2. Dependencias y reglas (ESLint, `src/CONVENTIONS.md`, `TERCEROS.md`).
3. `client/`.
4. Ferrebress: permisos, rutas y números.
5. Diseño de las pantallas con capturas (aprobación del responsable).
6. Pantallas.
7. De punta a punta y visuales.

Ninguna tarea toca lo que construyen las copias de seguridad o la auditoría, salvo la política de auditoría de las dos
tablas, que se suma cuando la auditoría exista.

## Justificación
- **Seguridad (1):**
  - el servidor revisa y vuelve a escribir todo XML, sin `DOCTYPE`, con topes de tamaño, elementos y lugar total, y
    guarda solo BPMN limpio;
  - nunca sirve SVG;
  - los permisos se verifican en cada ruta;
  - los números de seguridad tienen piso y techo en el código;
  - los diagramas van en las copias;
  - ningún cambio pisa a otro sin aviso.
- **Batería y datos (2):** el editor no pesa en la primera carga; se baja una vez por versión; abrir un diagrama trae
  solo su XML. Sin pedidos periódicos: los cambios de otros llegan por el canal que ya existe.
- **Velocidad (3):** el visor abre desde el caché y dibuja decenas de elementos al instante.
- **Agentes (4):**
  - una carpeta con su README;
  - una librería estándar y conocida en lugar de un editor propio;
  - pocas reglas nuevas (una carpeta `client/` en los módulos).
- **Disco, memoria, CPU (5–7):** dos tablas acotadas por un tope total; nada en memoria entre pedidos; la revisión
  corre solo al guardar.
- **KISS y costo:** bpmn-js es gratis y hace lo que pide la norma; lo propio se limita a los gestos del celular, el
  aspecto, la revisión y las operaciones.

## Lo que se pierde
- **El logo de bpmn.io queda siempre en el dibujo**, con su enlace, y la condición pasa a todo proyecto que copie el
  módulo: es la única dependencia del repositorio con una condición de uso.
- Editar con el dedo es posible pero lento para conectar y doblar flechas; los gestos son código propio.
- Los dos archivos de bpmn-js (≈ 190 KB) se guardan en todos los dispositivos, también en los que no abren Procesos.
- Un Preact 10 viaja dentro del archivo del editor, aparte del Preact 11 de la aplicación.
- El dibujo no lo lee un lector de pantalla.
- Sin mezcla de cambios: si dos personas editan a la vez, la segunda guarda una copia o descarta lo suyo.
- Sin papelera: un borrado, pasado el Deshacer, vuelve solo con una copia de seguridad entera.
- Traer un archivo de otro programa quita sus datos propios (propiedades técnicas, colores): volver a llevarlo a ese
  programa los pierde.
- Un archivo sin dibujo (solo la lista de elementos) no se puede traer.
- Solo se escribe el nombre de cada elemento: sin descripciones ni propiedades por elemento.
- `mountViewer.ts` y `mountEditor.ts` no tienen prueba unitaria: dependen de las de punta a punta.
- Los nombres que escribe la gente (por ejemplo, de una persona en un carril) son texto libre: no los alcanza la
  supresión de datos personales.

## Se revisa si
`bpmn.checkMs` pasa de 300 ms; bpmn-js cambia su licencia o deja de mantenerse; el responsable pide editar en el
celular de otra forma, propiedades por elemento, ejecutar los procesos, o un segundo proyecto necesita algo que el
módulo no trae.

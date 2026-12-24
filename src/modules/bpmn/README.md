# BPMN module: process diagrams

For the AI agent of **another project** that wants BPMN 2.0 process diagrams. Read only this folder: the module knows
nothing of the application it lives in (Ferrebress, ADR-0051). Copy `src/modules/bpmn/` as it is.

## What it does

- **An editor and a viewer** of BPMN 2.0 diagrams, one component (`BpmnCanvas`, Preact and SVG) in two modes, with no
  third-party diagram library and no third-party marks on screen. Touch gestures (one finger moves, two zoom), the
  keyboard (Tab walks the elements in process order; arrows, Enter, Supr, Ctrl+Z/Y/C/V; T, X, P and F add the next
  task, exclusive gateway, parallel gateway or end) and a screen reader (each element is a button with a label, and
  each change made with the keys is said in a live region). Every word comes from the host; every colour, size and
  font from `--bpmn-*` CSS variables.
- **A reader and a writer** of standard BPMN 2.0 XML with its drawing (DI), built on `saxen`. The same code runs in the
  browser and on the server. The reader rejects `DOCTYPE` and entities, caps size, depth, elements, lanes (50),
  coordinates (±1,000,000), tags (16 KB) and namespace declarations (50), so a file built to be slow is refused
  before it is read, removes other
  programs' data (extensions, colours, documentation, conditions) and turns other task types into plain tasks, saying
  so (`notices`). **Only the writer's own output is ever stored.**
- **Server operations** on Kysely, each in the host's transaction: create, save (with optimistic concurrency: a save
  over another's save is refused, checked before the file is read; the same drawing again makes no version), rename
  (only over the name and description the screen read), set back an earlier version, delete; the earlier versions
  kept, the total room, the number of diagrams, the limits. What is stored is read again first, so it always opens.
  Plus its migration and its tests.
- **The basic set only:** start and end events, task, exclusive and parallel gateways, sequence flow (with a name), at
  most one pool with lanes, and text annotations with associations. Any other BPMN element makes a file refused,
  naming it and how many (`unsupported_elements`). See «What full BPMN 2.0 still needs».
- It does not draw anything around the canvas (lists, buttons, dialogs), check permissions or know who someone is:
  the host does.

## Files and functions

```
shared/   plain TypeScript with valibot and saxen: the screens and the server import it
  types.ts          BpmnModel (nodes, flows, participants, annotations, associations), BpmnLimits, BpmnRead
                    { model, notices }, BpmnRefusal { code, message, limit?, elements? }, BpmnNotice, UnsupportedElement
  readBpmn.ts       readBpmn(source, limits) → BpmnRead | BpmnRefusal (never throws)
  writeBpmn.ts      writeBpmn(model, exporter) → the XML (BPMN 2.0 with DI); the same model gives the same text
  checkModel.ts     checkModel(model, limits) → BpmnRefusal | null: what the reader checks, on a model
  connectionRules.ts   connectionRules(connection, from, to): what may connect to what
  emptyModel.ts     emptyModel(): a new diagram, one start event
  bpmnLimits.ts     defaultBpmnLimits, bpmnLimitBounds, clampBpmnLimits(limits): cut every number to its bounds
  bpmnRefusal.ts    bpmnRefusal(code, details?): the refusals, with plain English messages for logs
  diagramSchemas.ts diagramDraftSchema (name ≤ 80, description ≤ 300), diagramRefSchema { id, version }
  fileFixtures.ts   goodFiles, badFiles: the files of fixtures/ by name, for the module's and the host's tests
server/   kysely; only the host's backend imports it
  tables.ts         BpmnTables (Kysely types), BpmnMigration
  bpmnWrite.ts      BpmnWrite { db: Transaction, limits, exporter, userId, now }: what every write gets
  bpmnError.ts      BpmnError(status, refusal): the answer's body { code, message, limit?, elements? }
  listDiagrams.ts   listDiagrams(db) → DiagramSummary[] (no XML), by name
  readDiagram.ts    readDiagram(db, id) → StoredDiagram (with its XML); 404 diagram_not_found
  listVersions.ts, readVersion.ts   the earlier versions, newest first, and one with its XML
  createDiagram.ts  createDiagram(write, { id, draft }) → { id, version: 1 } with emptyModel
  createDiagramFromXml.ts   createDiagramFromXml(write, { id, draft, source }) → the same plus notices (a copy, a seed)
  saveDiagramXml.ts saveDiagramXml(write, { id, version, source }) → { id, version, notices, versionsRemoved }
  renameDiagram.ts  renameDiagram(write, { id, version, draft, read }) → { id, version }; read: the name and
                    description the screen had (409 diagram_changed if they changed), and who renamed it is the last change
  restoreVersion.ts restoreVersion(write, { id, version, from }) → like a save, with that version's drawing
  deleteDiagram.ts  deleteDiagram(write, { id, version, read }) → how many versions went with it; read as in rename
  bpmnFixtures.ts   the module's own test helpers (in-memory SQLite)
client/   preact and @preact/signals; only the host's screens import it
  BpmnCanvas.tsx    the editor and viewer (props below); imports bpmnEditor.css
  useCanvasApi.tsx  BpmnCanvasApi: what the host does through the canvas's ref
  canvasTexts.ts    BpmnCanvasTexts: every word the canvas says
  bpmnEditor.css    the look, through --bpmn-* variables (it works with none set: a light look)
migrations/<yyyymmddhhmm>_bpmn_<what>.ts   export up(db, tableEnd)
fixtures/good, fixtures/bad   files the reader takes and refuses (one exported by Camunda, one with a DOCTYPE…)
```

What the writes refuse (`BpmnError`):

| Status | Codes |
|---|---|
| 400 | `not_bpmn`, `doctype_not_allowed`, `unsupported_elements` (with `elements`), `too_many_participants`, `too_many_lanes` (with `limit`), `nested_lanes`, `no_diagram_drawing`, `broken_diagram` |
| 413 | `diagram_too_large`, `too_many_elements` (with `limit`) |
| 409 | `diagram_changed` (the version, or a renamed one's name and description, is not what the screen read), `diagram_name_taken` (case and accents ignored), `diagrams_space_full`, `too_many_diagrams` (with `limit`) |
| 404 | `diagram_not_found` |

### `BpmnCanvas`

```tsx
<BpmnCanvas
  model={model}              // a BpmnModel: what readBpmn gave the host
  mode="edit"                // or "view": the viewer only moves and zooms
  texts={texts}              // BpmnCanvasTexts, in the host's language
  limits={limits}            // clampBpmnLimits(...): the same the host's server uses
  motion={true}              // false: no animation (the host's setting; prefers-reduced-motion is read too)
  readableScale={0.8}        // optional: the smallest scale it opens at (a phone), so the names can be read
  onChange={(model) => …}    // every change; the host keeps the latest to save it with writeBpmn
  onRefusal={(refusal) => …} // something the editor did not do (too many elements, a lane in a lane)
  ref={canvas}               // BpmnCanvasApi: undo, redo, canUndo, canRedo, zoom(factor), fit(), startCreate(kind),
                             // addLane(), load(xml) → BpmnRead | BpmnRefusal, exportSvg(), exportPng() → Promise<Blob>
/>
```

A `model` from the host that is neither the last one it gave nor the one on screen opens anew, fitted; giving back
what `onChange` sent changes nothing. The viewer stays fitted when the canvas changes size; the editor keeps where the
person left it. Its size is its parent's: give the parent a height.

## Plugging it in, step by step

1. **Path alias** `@modules` → `src/modules` in the TypeScript and bundler configs. The backend imports `server/*`
   and `shared/*`; the screens, `client/*` and `shared/*`.
2. **Packages and lint rule:** `saxen` 12.1.0 and `valibot` (shared), `kysely` without `sql` (server), `preact` and
   `@preact/signals` (client). Each part imports only itself and `shared/`, never above the module's folder; its tests
   also `vitest`, `better-sqlite3` and `fixtures/`.
3. **Migration:** the host's migrator loads `src/modules/*/migrations/*.ts` and calls `up(db, tableEnd)` with how its
   engine ends a `CREATE TABLE` (SQLite `` sql`strict` ``, PostgreSQL `` sql`` ``). Merge `BpmnTables` into the host's
   database type.
4. **Numbers:** five (`BpmnLimits`). The host keeps the size, the elements, the total room and the number of diagrams
   in its security configuration, and the earlier versions kept where its users change settings (0 to 50), and passes
   them through `clampBpmnLimits`, the same on the server and the screen. Each backup of the host carries the
   diagrams: count the total room in its size.
5. **Permissions:** the module checks none. The host declares its own (Ferrebress: see, change, delete) and every
   route checks one before calling the module; what a person may not do is not drawn.
6. **Routes** (Ferrebress's, ADR-0051 §4): `GET /list`, `GET /diagram/:id`, `GET /versions/:id`,
   `GET /version/:id/:version`, `POST /create`, `POST /save?id=…&version=…` (the body is the XML, with a size cap and its
   own content type), `POST /rename`, `POST /restore`, `POST /delete`. Each write runs in one transaction:
   `db.transaction().execute((trx) => saveDiagramXml({ db: trx, limits, exporter, userId, now }, …))`, so the
   module's rows and the host's own (an audit, a notice) commit together. Once it commits, tell the other open screens.
7. **Errors:** the host's error handler answers a `BpmnError` with `c.json(error.refusal, error.status)`; its screens
   say each code in their own words (`unsupported_elements` with the element keys, `timerEvent (2)`, translated).
8. **Screen:** read the XML with `readBpmn` and give the model to `BpmnCanvas`; save with
   `writeBpmn(model, exporter)`. «Download» is `writeBpmn` and `exportSvg`/`exportPng`; «bring a file» is
   `canvas.load(text)`, which can be undone. Load the canvas with `import()` when a diagram opens: it is a file apart
   (Ferrebress keeps it under 40 KB gzip).
9. **Look:** fill the `--bpmn-*` variables with the host's tokens (`--bpmn-background`, `--bpmn-shape`, `--bpmn-line`,
   `--bpmn-text`, `--bpmn-accent`, `--bpmn-accent-glow`, `--bpmn-band`, `--bpmn-hover`, `--bpmn-danger`,
   `--bpmn-danger-soft`, `--bpmn-lane-mark`, `--bpmn-pad`, `--bpmn-pad-hover`, `--bpmn-pad-line`, `--bpmn-font`,
   `--bpmn-radius`, `--bpmn-input-radius`, `--bpmn-focus-radius`, `--bpmn-line-width`, `--bpmn-end-width`): a change of
   palette or mode is seen at once. There are no `style` attributes: a strict CSP needs nothing.

## Tables

| Table | Columns | Notes |
|---|---|---|
| `bpmn_diagram` | `id`, `name`, `name_key` (unique), `description`, `xml`, `xml_bytes`, `xml_sha256`, `elements`, `version`, `created_at`, `updated_at`, `updated_by` | id: a host UUID; `name_key`: lowercase without accents; `xml`: only what `writeBpmn` wrote; `version`: 1, then +1 on every save |
| `bpmn_diagram_version` | `diagram_id`, `version`, `xml`, `xml_bytes`, `saved_at`, `saved_by` | key (`diagram_id`, `version`); the earlier ones only |

Text and integer columns only, no raw SQL, no database defaults; `updated_by` and `saved_by` have no foreign key: the
users table is the host's.

## Tests

The module's own tests (`*.test.ts` here) run without the host, on Node and an in-memory SQLite database, with its
`fixtures/` and 100 % coverage of its `.ts`: the reader with every good and bad file, the round trip
(`readBpmn(writeBpmn(m))` gives `m`), `checkModel` and `connectionRules`, every rule of the editor (routes, the next
element, lanes, history, hit-testing, the viewport, gestures with invented events, the keys, the names' layout) and the
server operations (versions, refusals, total room, versions past the limit). The host must have:

- a route test: every route checks a permission first, and someone without it gets 403;
- its permissions matching its specification, and its numbers passing through `clampBpmnLimits`;
- that a save over another's is refused (409), and that the room and the versions follow its settings;
- end-to-end walks: create, draw with «add» and with the next one, lanes, save, two pages saving the same one, bring
  in every good file of `fixtures/` (also the one of another program) and a bad one, download and bring back the same,
  versions, delete; on a phone with taps and two fingers; with the keyboard alone;
- visual tests of the list, the viewer and the editor, in each of its modes (light and dark, if it has them).

## What full BPMN 2.0 still needs

A reference list. **Effort:** small (one task), medium (two or three), large (more). **Room:** whether the design
takes it without rework.

| Family | Missing | Effort | Room |
|---|---|---|---|
| Task types | User, service, script, send, receive, manual, business rule (a corner icon) | Small | Yes: one more `NodeKind` and reader case |
| Event definitions | Timer, message, signal, error, escalation, compensation, conditional, link, terminate, on start and end | Medium | Yes: events gain a definition, with one icon each and their rules |
| Intermediate events | Catch and throw, inside a sequence | Small (after the above) | Yes: one more node kind |
| Boundary events | Attached to an activity's border, interrupting or not | Medium | Mostly: the model gains `attachedTo`, and moving learns to carry attached nodes |
| Other gateways | Inclusive, complex, event-based | Small (event-based: medium, for its rules) | Yes |
| Sub-processes | Collapsed and expanded (with children), event, transaction | Large | Partly: the process is flat today; nesting changes move, select, hit-testing and DI (one plane per collapsed one) |
| Call activity | An activity calling another process | Small | Yes; picking the called process is the host's job |
| Data | Data object (and reference), data store, inputs and outputs, data associations | Medium | Yes: off-flow nodes like annotations, with their own connections |
| Several pools | More than one participant, message flows, black-box pools | Medium | Yes: `participants` is already a list capped at 1 |
| Groups | Dashed frame with a category | Small | Yes |
| Markers | Loop, multi-instance (sequential and parallel), compensation, ad hoc | Small | Yes |
| Flows | Manual bend points, conditions, default flow | Small to medium | Yes: waypoints are already stored |
| Properties | Documentation and attributes per element (a panel) | Medium | Yes: the reader stops stripping them |
| Other diagrams | Choreography and conversation | Large | No: other shapes, DI and rules; another editor on the same `shared/` |
| Standard's rules | Every constraint of the specification, not only connection rules, with warnings while drawing | Medium | Yes: `checkModel` grows by family |
| Execution | Expressions, item definitions, interfaces, messages | Large | Yes to store them; needs a properties panel and is useless without an engine |

**Conformance classes** (BPMN 2.0 §2, Process Modeling Conformance):
- The basic set covers **part of the Descriptive class**, without reaching it.
- **The whole Descriptive class** also needs:
  - user and service tasks;
  - message and timer start events, and message and terminate end events;
  - collapsed and expanded sub-processes and call activity;
  - data objects, data stores and their associations;
  - several pools with message flows;
  - groups and documentation.
- **Analytic** adds the remaining events and gateways, markers, boundary events and event sub-processes.
- **Common Executable** adds the execution data.
- **Full** is everything, with choreography and conversation.

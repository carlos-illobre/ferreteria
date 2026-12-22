# BPMN module: process diagrams

For the AI agent of **another project** that wants BPMN 2.0 process diagrams. **Not built yet:** this folder holds
only this README. The design is in Ferrebress's `docs/adr/0051-diagramas-bpmn.md` (Spanish). Construction rewrites
this README with the functions, the tables, the adoption steps and the tests the host must have, as
`src/modules/access/README.md` does.

## What it will do

- An editor and a viewer of BPMN 2.0 diagrams, written in Preact 11 and SVG, with no third-party diagram library and
  no third-party marks on screen. They have touch gestures, keyboard use and screen-reader labels for every element.
  The host's look comes in through CSS variables (`--bpmn-*`).
- A reader and a writer of standard BPMN 2.0 XML with DI, built on `saxen` (MIT). The same code runs in the browser
  and on the server.
  - The reader rejects `DOCTYPE` and entities, caps size, depth and element count, and strips unknown namespaces.
  - Only the writer's own output is ever stored.
- Server operations on Kysely, with versions and optimistic concurrency, plus migrations, fixtures and tests.
- **The basic set only:** start and end events (none), task, exclusive and parallel gateways, sequence flow (with a
  name), at most one pool with lanes, and text annotations with associations.
  - Imported task types (user, service and the rest) become plain tasks.
  - Any other BPMN element makes the import fail, naming it.

## Layout

`shared/`, `server/`, `client/` and `migrations/`, like every module in Ferrebress's `src/CONVENTIONS.md`, plus
`fixtures/`:
- `shared/` is plain TypeScript with `valibot` and `saxen`: the model, the XML reader and writer, the checks and the
  limits;
- `server/` uses Kysely: the tables and the operations;
- `client/` is the editor and viewer. Unlike the other modules' `client/` (DOM TypeScript, no framework), this one
  also imports `preact` and `@preact/signals`. A host on another framework mounts it in a container element.

**Dependencies** (exact versions in the host's `package.json`): `saxen` 12.1.0 (MIT, no dependencies of its own)
and `valibot` in `shared/`; also `kysely` (no raw SQL) in `server/`; `preact` and `@preact/signals` in `client/`.
Nothing else: no bpmn-js, diagram-js or bpmn-moddle. Ferrebress's ESLint enforces each part's list.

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

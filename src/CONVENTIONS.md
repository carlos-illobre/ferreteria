# Code conventions

Read before touching `src/`. Decisions: `docs/adr/` (index in its README); build order: `docs/plan/`. ESLint enforces the limits;
`pnpm check` must pass (the same checks every PR runs, workflow «Revisión»: ADR-0011): lint, types,
format, own checks (headers, links, migrations), secrets, `pnpm audit --prod`, tests with coverage,
build and first-load size.

## Principles
- KISS, YAGNI. Build only what a screen needs today.
- The app itself is the visual reference: a screen's look changes only on purpose, never as a side effect.
  `/dev/ui` (development only, `app/dev/`) shows the pieces in their states; `?g=<name>` shows one.
- One responsibility per module. Organize by feature (use case), never by technical layer.
- No abstraction (interface, base component, generic layer) without two real users today.
- One place per business rule; do not merge code that only looks alike.
- `src/frontend/lib/` knows nothing about this product: no Spanish domain words, no mocks, no routes.
- `src/shared/` is plain TypeScript for both sides: no Preact, no DOM, no Node APIs.

## Layout (ADR-0008, ADR-0012)
```
src/frontend/lib/ui/<Name>/<Name>.tsx + .module.css   reusable components
src/frontend/lib/ui/index.ts                           the only re-export file (public API of lib/ui)
src/frontend/lib/theme/  src/frontend/lib/format/      tokens, themes, fonts; formatters (money, percent, plurals, search words)
src/frontend/lib/store/                                screen stores: createSelection, useStore, useLoaded
src/frontend/lib/dev/                                  development-only plumbing: mock delay, kept mock
src/frontend/domain/<Name>/                            business pieces used by 2+ features (ProductFinder…)
src/frontend/domain/mocks/                             test data shared by several features
src/frontend/app/                                      shell: routes, menu, session, preferences
src/frontend/features/<feature>/<Name>Screen.tsx       one screen per route
src/frontend/features/<feature>/components/<Name>.tsx  feature-only pieces
src/frontend/features/<feature>/{api.ts,mocks/}        data access (mocks today, backend later)
src/shared/<feature>/types.ts                          data exchanged with the backend (contract)
src/shared/<feature>/<rule>.ts                         business rules (pricing.ts…)
src/shared/dates/  src/shared/arrays/                  plain helpers both sides use: ISO days; replaceById, insertAt, sumBy
src/backend/                                           empty until the backend stage
```
Aliases: `@lib`, `@domain`, `@app`, `@features` (inside `src/frontend/`), `@shared`, `@backend` (only in
`src/backend/`).
Imports: `shared` → nothing (no Preact). `frontend` → never `backend`. `backend` → `shared` and itself:
a folder of `src/backend/` imports another only through `@backend/` and only a common one (`app`, `db`,
`daily`, `reading`), never with `../`; Kysely's `sql`, `better-sqlite3` and `pg` only inside `db/`. `lib` → nothing above it, except
`@shared/dates` (generic ISO-day functions that `shared` rules also need; ESLint allows only that folder).
`domain` → `lib`, `shared`. `features/x` → `lib`, `domain`, `shared` (never another feature).
`app` → `lib`, `domain`, `features`, `shared`.
Where a piece goes: generic → `lib/ui`; knows the business and 2+ features use it → `domain`;
one feature only → `features/<feature>/components`; rule or type without UI → `shared`.

## Naming
- Files: `PascalCase.tsx` for components, `camelCase.ts` otherwise, `<Name>.module.css` next to its component.
- One exported symbol per file, named like the file. Named exports only; no `export default`.
- Props type: `<Name>Props`. Event props: `onX`. Booleans: `isX`, `hasX`, `canX`.
- api.ts functions: `getX`, `listX`, `saveX`, `deleteX`; always `async`, return typed data.
- CSS classes in modules: camelCase (`.row`, `.isOpen`). Tokens: `var(--name)` only, never raw colors/sizes.
- Names are unique across `src/` (grep-friendly): no `utils.ts`, `helpers.ts`, `index.tsx` components.
- A screen's store: `createX(data): X` builds the signals (`features/x/createX.ts`), `xActions(store): XActions`
  the actions, and the context holds `XStore = X & XActions` (`XContext`, read with `useX()` built on
  lib/store `useStore(XContext)`). No `XState` for a store: `State` is for a value of a state machine
  (`InvoiceState`, `ReportState`). Filter types carry their screen: `AnomalyKindFilter`, not `KindFilter`.

## Limits (ESLint)
Cyclomatic complexity ≤ 5 · function ≤ 40 lines · file ≤ 150 lines · nesting depth ≤ 2 ·
params ≤ 3 (use one props object) · no `any` · no non-null `!` · explicit return types on exports.

## Components
- Props in, events out. No data fetching, no mocks, no business rules inside `lib/ui`.
- Texts come from props; `lib/ui` may default to Spanish (`closeLabel = "Cerrar"`).
- State: local `useSignal`/`useComputed`; lift to the screen only when two children need it.
- Desktop and phone share the component (ADR-0009). Layout differences: CSS media query at the
  token breakpoint. Interaction differences (dialog vs sheet, sidebar vs bottom bar): `useViewport()`.
- Motion: abundant; any property may be animated when it improves the experience (docs/ux/lineamientos.md
  «Movimiento»); everything turns off with the motion setting and reduced motion. CSS keyframes,
  transitions or WAAPI only: no View Transitions and no element-to-element morphs; the one exception is
  the mode/palette fade (`lib/theme/fade.ts`).

## Visual tests
`tests/visual/<screen>.spec.ts` (Playwright, production build) keeps each screen's approved look:
the default state on desktop and phone, light and dark; every other view and layer, light; and the states
reachable from the UI that have their own design. Only drive the UI (no hooks in `src/`); use `open()` and
`shot()`. A failing shot is a design change: fix it, or have it approved and refresh the snapshots with the
«Frontend · pruebas visuales» workflow (`pnpm test:visual:update` locally).
They run in CI on every PR, next to the review; nobody waits for them. Locally, don't run the whole suite:
only when a change is meant to touch how something looks, run the screens it touches
(`pnpm test:visual -g <screen>`, seconds). If CI fails, its «informe-visual» artifact has the diffs.

## Comments
English, only the why, one line when possible. First line of each screen: requirement ids
(`// CU-09 RF-VE-02`). No comments that restate types or names.
Every code file in `src/backend`, `src/shared`, `tests`, `tools` and `deploy` starts with a header comment:
what it is and its RF/CU/ADR ids, if any (`pnpm checks`).

## Tests (ADR-0046)
Vitest, `x.test.ts` next to `x.ts`; each case names the RF or CU it comes from. `pnpm test` runs in mocks
mode (`<folder>/<name>` resolves to `<folder>/mocks/<name>.ts` when it exists) and demands 100 % coverage
of `src/backend`, `src/frontend/lib/http` and each feature whose `api.ts` calls `@lib/http` (its `.ts`
files but `api.ts` and `mocks/`). No coverage ignore comments: untested code is deleted or gets the test
of its requirement.

## Domain glossary (Spanish spec → code)
| Spec | Code |
|---|---|
| Venta / Vender | sale / sell |
| Renglón (de venta/pedido) | line |
| Cobrar / Cobro | charge |
| Medio de pago | paymentMethod |
| Factura A / B | invoiceType `"A"`/`"B"` |
| Lista de precios / Planilla | priceList / sheet |
| Proveedor | supplier |
| Producto provisorio | provisionalProduct |
| Costo / Base del precio | cost / priceBase |
| Ganancia (%) | markup |
| Precio a mano | manualPrice |
| Stock mínimo | minStock |
| Ubicación (en el local) / Ubicación y mínimo | location / stockPlace |
| Dar de baja / Baja | writeOff |
| Discontinuado / No vendible | discontinued / notForSale |
| Ficha (de un producto) | productFile |
| Inventariado / Sin contar | counted / uncounted |
| Conteo | stockCount |
| Pedido | order (purchase order to a supplier) |
| Recepción / Remito | receiving / deliveryNote |
| Factura de proveedor | supplierInvoice |
| Caja / Cierre de caja | cashRegister / cashClose |
| Cuenta corriente | account (customer credit) |
| Cliente | customer |
| Costo fijo | fixedCost |
| Anomalía | anomaly |
| Administración / Configuración | admin / settings |
| Deshacer | undo |
| Sugerencias | feedback |
| Reporte (error o mejora) | report |
| Parámetro | param |
| Usuario autorizado | authorizedUser |

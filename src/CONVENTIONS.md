# Code conventions

Read before touching `src/`. Decisions: `docs/adr/` (index in its README); build order: `docs/plan/`. ESLint enforces the limits;
`pnpm check` must pass (the same checks every PR runs, workflow «Revisión»: ADR-0011): lint, types,
format, own checks (headers, links, migrations, deploy and CI scripts, git conflict markers, no supplier's sheet), secrets, `pnpm audit --prod`, tests with
coverage, build and first-load size. The full suites (all unit tests with coverage, end-to-end, visual) run on
GitHub, on the PR; locally run lint, types, format, `pnpm checks`, `pnpm secrets` before every push, and only the
tests of what changed. A PR is ready when every check is green. A change that is only documentation (`proceso-sdd/`, and `.md` outside `src/`,
`tests/`, `tools/`, `deploy/` and `.github/`: `tools/ci/changes.mjs`) runs in CI only format, own checks and
secrets, skips the end-to-end tests and deploys nothing; a change to `.md` inside those folders, or to anything
else, runs everything. Only a change to a file of the image (per `.dockerignore`) builds and deploys
(ADR-0041 §1 and §6).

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
src/modules/ui-kit/client/ui/<Name>/                   the kit's pieces: <Name>.tsx + <Name>.module.css
src/modules/ui-kit/client/ui/index.ts                  the only re-export file (public API of the pieces)
src/modules/ui-kit/THIRD-PARTY.md                      notices of what the kit copies (Lucide, the fonts): the same
                                                       texts as src/frontend/public/LICENSES.txt
src/modules/ui-kit/client/theme/                       tokens, themes, fonts, palettes; the mode/palette fade
src/modules/ui-kit/client/motion/                      isMotionReduced: the motion setting or the system's
src/modules/ui-kit/client/store/                       screen stores: createSelection, useStore, useLoaded, runHook
src/modules/ui-kit/client/frame/                       the app frame (ADR-0009): createFrame(setup); the setup is
                                                       app/frameSetup.ts
src/frontend/lib/http/                                 the one HTTP client (http.get/post/upload, HttpError, httpSettings; sendLive;
                                                       firstTries: the Acted-At of each action, RF-AU-06)
src/modules/ui-kit/client/storage/                     the only way into the browser's storage: localValue, sessionValue
                                                       (every key under the build's prefix; ESLint forbids the globals)
src/frontend/lib/image/                                images shrunk to WebP before uploading: shrinkImage, imageSizes, captureScreen
src/frontend/lib/pdf/                                  a PDF as pictures and on paper (pdf.js, loaded apart): pdfPages, printPages,
                                                       useSharpPages (drawn at the size they are seen)
src/frontend/lib/dev/                                  development-only plumbing: mock delay, kept mock
src/frontend/domain/<Name>/                            business pieces used by 2+ features (ProductFinder…)
src/frontend/domain/mocks/                             test data shared by several features
src/frontend/app/                                      shell: routes, menu, session, preferences
src/frontend/features/<feature>/<Name>Screen.tsx       one screen per route
src/frontend/features/<feature>/components/<Name>.tsx  feature-only pieces
src/frontend/features/<feature>/{api.ts,mocks/}        data access: api.ts asks the backend; mocks/ the same exports, invented
src/shared/<feature>/types.ts                          data exchanged with the backend (contract)
src/shared/<feature>/<rule>.ts                         business rules (pricing.ts…)
src/shared/arrays/  src/shared/units/                  plain helpers both sides use: replaceById,
                                                       insertAt, sumBy; toE4, toCents, fromE4, fromE2 (ADR-0023 units)
src/shared/security/securityLimits.ts                  every security number (ADR-0049 §6; «Numbers» below)
src/backend/<feature>/  src/backend/{app,db,daily,reading}/   see «Backend» below
src/modules/<module>/{shared,server,client,migrations}/  reusable modules that know nothing of Ferrebress (access: roles
                                                       and permissions, ADR-0047; anomalies, ADR-0052; audit: who
                                                       did what, ADR-0050; bpmn: process
                                                       diagrams, ADR-0051; es-ar: amounts, numbers and days as
                                                       every screen and every server text writes them, ADR-0055;
                                                       keyboard-navigation: the arrows, and shortcuts: Alt and a
                                                       letter, ADR-0058;
                                                       mailer: mails from one Gmail that only sends, ADR-0062;
                                                       notices: notices by permission, ADR-0056;
                                                       payslip: a month's salary receipt, to the cent, ADR-0061;
                                                       offline-queue: what was done without a network, ADR-0060;
                                                       request-guard: the common checks of every request, ADR-0054;
                                                       signin: Google, passkeys, the computer's code and the
                                                       sessions, ADR-0053), each with its README.md
src/shared/<feature>/permissions.ts                    the feature's permissions (`permissions: PermissionDeclaration[]`,
                                                       as in docs/requerimientos/permisos.md), joined by glob in
                                                       `@shared/roles/permissionCatalog`
```
Aliases: `@lib`, `@domain`, `@app`, `@features` (inside `src/frontend/`), `@shared`, `@backend` (only in
`src/backend/`), `@modules`.
Imports: `src/modules/*` is the lowest layer: a module imports only itself (never above its folder), `kysely` (no
`sql`), `hono`, `valibot` and, in `server/`, the libraries its README lists under «Libraries» (ADR-0053 §1); its
`shared/`, only itself and `valibot`; its `client/` (ADR-0052 §7, ADR-0055 §3), only itself, its `shared/`, Preact 11
(`preact`, `preact/*`), `@preact/signals` and the libraries its README lists, nothing else of the frontend (no
`preact-iso`, `@lib`, `@domain`, `@app`, `@features`); a `client/` may have subfolders, so «never above its folder» is
measured by depth, as in `src/backend`. The exception is `bpmn` (ADR-0051 §1), with its own rule: its
`shared/` also imports `saxen`; its `server/`, itself, its `shared/`, `valibot`, `saxen` and `kysely` (no `sql`); its
`client/`, itself, its `shared/`, `preact` and `@preact/signals` (`.ts` and `.tsx`). `shared` → a module's `shared/`
only; `frontend` → its `shared/` and `client/`; `backend` → its `shared/` and `server/`.
The `client/` of `anomalies`, `keyboard-navigation`, `offline-queue` and `shortcuts` has no framework: only itself and its
`shared/` (ADR-0052 §7, ADR-0058 §6, ADR-0060 §9). The two keyboard modules never import each other: only `src/frontend/app/keyboard/` joins
their `client/`, and `features/shortcuts` takes `captureKey`.
**Leaf modules** (ADR-0055 §1): a module with no `**Depends on:**` line in its README depends on no other module (a
leaf, like `es-ar`). A module may also import the `shared/` of the leaf modules its README declares on that line
(`` **Depends on:** `es-ar` ``), from its `shared/`, `server/` and `client/`; never another module, nor a module that is
not a leaf (ESLint reads the line and stops on a dependency that is not a leaf).
`shared` → nothing else (no Preact, never a module's `client/`). `frontend` → never `backend`. `backend` → `shared` and itself:
a folder of `src/backend/` imports another only through `@backend/` and only a common one (`app`, `db`,
`daily`, `reading`), never with `../`; Kysely's `sql`, `better-sqlite3` and `pg` only inside `db/`. `lib` → nothing above it, except
a module's `shared/` and the kit's `client/` (`@modules/ui-kit/client/*`: theme, motion, storage, store, frame; ADR-0055 §1)
(modules are the lowest layer: the kit's pieces write amounts, numbers and days with
`@modules/es-ar/shared/*`, ADR-0055 §1; `lib/http` takes the header names and `ErrorBody` from
`@modules/request-guard/shared/protocol`, ADR-0054 §2–3, and `Acted-At` from `@modules/audit/shared/actedAtHeader`,
ADR-0050 §4).
`domain` → `lib`, `shared`. `features/x` → `lib`, `domain`, `shared` (never another feature).
`app` → `lib`, `domain`, `features`, `shared`.
Where a piece goes: generic → the kit (`@modules/ui-kit/client/ui`); knows the business and 2+ features use it → `domain`;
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
  the kit's `useStore(XContext)`). No `XState` for a store: `State` is for a value of a state machine
  (`InvoiceState`, `ReportState`). Filter types carry their screen: `AnomalyKindFilter`, not `KindFilter`.

## Limits (ESLint)
Cyclomatic complexity ≤ 5 · function ≤ 40 lines · file ≤ 150 lines · nesting depth ≤ 2 ·
params ≤ 3 (use one props object) · no `any` · no non-null `!` · explicit return types on exports.

## Components
- Props in, events out. No data fetching, no mocks, no business rules inside the kit's pieces.
- Texts come from props; the kit's pieces may default to Spanish (`closeLabel = "Cerrar"`).
- A window with a form is the kit's `FormDialog` (`problems`: what is missing or wrong, by its box's id), or `FormCheck` with `FormButton`: never
  a main button that is off (RF-GE-14). Any other button that can do nothing now takes `offWhy`, the reason, which it shows; `isDisabled` is
  only for while something is on its way. A question that one tap answers is an `AnswerRow` (RF-GE-17), never a window.
- What is almost never seen, or comes after the first screen, is fetched with `useApart(load, isAsked)` (`@lib/apart/useApart`, ADR-0006): null until it
  arrives. A window goes with `windowsApart`, which also says when it could not come.
- State: local `useSignal`/`useComputed`; lift to the screen only when two children need it.
- Desktop and phone share the component (ADR-0009). Layout differences: CSS media query at the
  token breakpoint. Interaction differences (dialog vs sheet, sidebar vs bottom bar): `useViewport()`.
- Motion: abundant; any property may be animated when it improves the experience (docs/ux/lineamientos.md
  «Movimiento»); everything turns off with the motion setting and reduced motion. CSS keyframes,
  transitions or WAAPI only: no View Transitions and no element-to-element morphs; the one exception is
  the mode/palette fade (`@modules/ui-kit/client/theme/fade.ts`).
- A heavy window opened with a tap (the camera, the report) stays out of the first load: `windowsApart.of(() => import(…), (file) => file.X)`
  (`domain/WindowsApart`, ADR-0006), with an `onClose`; it is fetched once the first screen is up; one declared in a
  file that is itself apart (`MarkShot`, in the report's), only when it opens.

## Sizes of text and «Letra grande» (RF-CF-28)
- Every size of text, line and height of what holds text is a token of the theme's scale named after its ordinary px (`--t13`, `--l18`,
  `--h40`; the number of a card, `--figure-m`): the mode changes the scale (`theme/largeText.css`). A loose one fails `pnpm checks`
  (`tools/checks/looseText.mjs`).
- What else a screen changes in that mode goes in its own module, under `@container screen (min-width: 1px)`: `screen` is a container only
  in the mode, so the ordinary look and the phone never change.
- **Little room** goes under `@container tight (max-width: 66em)`: with large text, a window 1366 px wide; with the ordinary one, a window
  narrower than 1300 px (the browser's zoom at 110 or 125 %), and `54em` is the zoom at 150 %. A wider ordinary window is never `tight`.
  In a low window (up to 700 px) a screen whose cards would be squeezed says its `min-height`, and `.screen` scrolls with its «more below».
  With large text the zoom goes further: `@container screen (max-width: 54em)` is 125 % and `46em`, 150 %; there `Columns` with
  `canStack` puts its side under the main column (a table that needs the width; never a side that shows what was chosen).
  Outside the screen (menu, windows): `html[data-text="large"]` inside `@media (min-width: 900px)`.
- `tests/e2e/largeTextScreens.spec.ts` opens every screen in the mode, at 100 % and with each zoom, and measures that nothing is
  small, cut, written over something else, out of reach or with a horizontal bar; `largeTextZoom.spec.ts`, what shows after a tap;
  `narrowWindow.spec.ts`, the ordinary look with the browser's zoom.

## Visual tests
`tests/visual/<screen>.spec.ts` (Playwright, production build) keeps each screen's approved look:
the default state on desktop and phone, light and dark; every other view and layer, light; and the states
reachable from the UI that have their own design. Only drive the UI (no hooks in `src/`); use `open()` and
`shot()`. A failing shot is a design change: fix it, or have it approved and refresh the snapshots with the
«Frontend · pruebas visuales» workflow (`pnpm test:visual:update` locally).
They run in CI on every PR, next to the review; nobody waits for them. Locally, don't run the whole suite:
only when a change is meant to touch how something looks, run the screens it touches
(`pnpm test:visual -g <screen>`, seconds). If CI fails, its «informe-visual» artifact has the diffs.
The public demo (RF-US-14) is a build-time flag of the GitHub Pages build only (`VITE_PUBLIC_DEMO=1`,
`features/login/publicDemo.ts`): `tests/visual/publicDemo.spec.ts` runs against a second build with it, on
`VISUAL_PORT + 1`; every other spec, `pnpm dev` and the stores' tests run without it.

## Comments
English, only the why, one line when possible. First line of each screen: requirement ids
(`// CU-09 RF-VE-02`). No comments that restate types or names.
Every code file in `src`, `tests`, `tools` and `deploy` starts with a header comment: what it is and its
RF/CU/ADR ids, if any (`pnpm checks`).

## Tests (ADR-0046)
Vitest, `x.test.ts` next to `x.ts`; each case names the RF or CU it comes from. `pnpm test` runs in mocks
mode (`<folder>/<name>` resolves to `<folder>/mocks/<name>.ts` when it exists) and demands 100 % coverage
of `src/backend`, `src/shared`, `src/frontend/lib/http`, every feature's `.ts` and the pieces `vitest.config.ts`
lists, but the requests (`api.ts`, `<x>Api.ts`) and `mocks/`: the end-to-end tests cover those. No coverage ignore comments: untested code is deleted or gets the test
of its requirement. Tests run in Node, without a page; a module whose code is all about the page
(`keyboard-navigation`, `shortcuts`) asks for a simulated browser with `// @vitest-environment happy-dom` under the
test's header (ADR-0058 §8). It draws nothing: what depends on sizes or on the browser's own keys goes in Playwright. A module that keeps things in the browser's
database (`offline-queue`) tests it with `fake-indexeddb` (ADR-0060 §9).

### A feature's data (model slice: `feedback`, `settings`)
- `api.ts` calls `@lib/http` (`http.get`, `http.post`, `http.upload`; a failure is an `HttpError` with its `kind`); a
  photo or capture goes through `@lib/image` first (`shrinkImage(blob, imageSizes.x)`, ADR-0026 §1). `mocks/api.ts`
  keeps the same exports (`app/apiMocksMatch.ts`) and is used only in mocks mode (visual tests, `pnpm dev`, store
  tests) and, in the real build, in the sample phone's frame of the computer's Ingreso (`app/demo/`, ADR-0046 §7);
  `api.ts` never re-exports it.
- The menu's counts (open anomalies, orders awaiting goods) load once after the session (`app/menuCounts.ts`);
  the screens that change them update `openAnomalyCount` (`domain/Anomaly`).
- Store tests (`features/<f>/<name>.test.ts`, Node, no page): `vi.mock("./mocks/api", { spy: true })`, then
  `vi.mocked(api.saveX).mockRejectedValueOnce(httpFailure(kind))` (`@lib/http/httpFailure`) for «error al guardar»,
  «sesión vencida» and «sin conexión»; `lastToast()` (`@modules/ui-kit/client/ui/Toast/lastToast`) is the notice shown. `useX()` runs with `runHook(useX, (inner) => h(XContext.Provider, { value }, inner))`
  (`@modules/ui-kit/client/store/runHook`). A store's `.ts` imports toasts from their files (`@modules/ui-kit/client/ui/Toast/showToast`,
  `saveWithUndo`, `saveOrRetry`, `showFailure`): `ui/index` loads every component, which needs a page.
- A save that fails: `showFailure` (RF-GE-02) with «Reintentar»; what is on screen is not lost. A service's key is never
  retried from a notice: its load window says it failed and keeps it (ADR-0049 §3). «Salir», an account taken away and
  another account coming in drop every «Reintentar» (`dropFailures`): it would go in the name of whoever is in.
  What waits for its «Deshacer» (`waitingSends`) goes at once on «Salir», before the session ends (`sendWaiting`); what is
  not saved is asked about one by one (`app/leaving.ts`: a failed save never goes again on its own). A save counts as on its way through
  `saveOrRetry` or `sendWithUndo`; one that asks something first, through `countSaving`. Its api function takes the `key` they give (`sameKey` for a `showFailure` of its own), never one made at each try; and
  is dropped unsent when another account comes in or the account is taken away (`dropWaiting`; ADR-0027 §3).
  Each one keeps the screen it was done on (`toastSettings.placeOf`, `app/screenPlace.ts`): when the same account can
  no longer open that screen, what waits or failed there goes unsent and the person reads «No se hizo el cambio»
  (`dropGone`, `app/dropLost.ts`; S5 UI-1). The menu's numbers start again at 0 when the account or its permissions
  change (`menuCounts.forget`, `anomalyCountRound`; S5 UI-5). A change already on
  screen is saved with `saveOrRetry(save, { text, retriedText })`, which shows it. A change that may need to
  confirm who acts (RF-US-29) passes `revert` too: the person not confirming fails the request as `cancelled`, and
  `saveOrRetry` (and `sendWithUndo`, with its `undo`) puts the screen back without any notice.
- What a screen changes of a product (barcode, photo, %, place and minimum, write-off) goes through
  `domain/ProductEdits` (`productEdits(products)` for a list, its requests in `productEditsApi.ts`), never a copy
  in the feature's `api.ts`. The linked phone is `useLinkedPhone()` (`domain/LinkedPhone`; `ScanDialog` reads it
  itself): no screen data carries it.
- What the device keeps for a person (the sale in progress, the unsaved drawing) goes through `personValue` (`domain/KeptForPerson`), never `sessionValue`: it
  carries whose it is (`accountMark`), comes back only to that account once the server said who is in (`whoIsIn`, set
  by `app/session.ts`), and nothing is written after «Salir» (RNF-29; S6 UI-2, UI-4). Leaving and signing in open the next screen with
  `openFresh` (`features/login`), never the router alone: the page loads again (ADR-0043 §9). Preferences of the device
  (mode, palette, views, the frame) stay in `localValue`/`sessionValue`.
- `app/main.tsx` sets `httpSettings.apiVersion` from `src/shared/api-version.ts` before anything asks the server.

### Temporary folders in tests
`tempFolder()`: `@backend/app/tempFolder` in Vitest (deleted when the file's tests end), `tools/tempFolder.ts` for what Node
or Playwright runs (deleted when the process ends). Never `mkdtemp`: `pnpm checks` fails (`tools/checks/tempFolders.mjs`).

### A date in a form (RF-GE-16)
Every box of a date is the kit's, with its calendar: `DateField` when it always holds a date (ISO in and out), `DateInput` when
it is still being filled in (what is typed); both with `kind="month"` for a month. What is no box (a button) opens the same one with
`CalendarPopover`. Its `min` and `max` say by themselves why a date is refused. The pieces are tested once (`tests/e2e/dateBoxes.spec.ts`): a
screen only tests that its date is shown and saved. A box of its own for «dd/mm/aaaa», an `<input type="date">`, a `Select` of
months or another calendar fails `pnpm checks` (`tools/checks/dateBoxes.mjs`).

### End-to-end tests (`tests/e2e/`)
`pnpm exec playwright test -c tests/e2e`: builds the app and starts `tests/e2e/server.mjs` (the real backend on a
new database filled by `db/seed`, the fixed clock of `e2eSession.ts` and a session of the first invented user; no
test routes). A test opens a screen with `signedIn(page, path)` (cookie + browser clock), drives only the UI and
cites its RF. Workflow «Recorridos completos» (`e2e.yml`), in two
parts at once, by file, each with its own server and database: a test creates or simulates what it needs, never counts on
another file's. Its actions are pinned by commit SHA.

## Backend (ADR-0020, ADR-0021, ADR-0022, ADR-0028)
```
src/backend/app/            server: main.ts, startServer.ts, server.ts (the common checks, in order), testApp.ts
src/backend/db/             dialect.ts (the only non-portable code), migrate.ts, schema.ts, tables/<owner>.ts,
                            migrations/<yyyymmddhhmm>_<feature>_<what>.ts
src/backend/daily/          one file per daily task (ADR-0037)       src/backend/reading/   reading documents (ADR-0034)
src/backend/<feature>/      same name as src/frontend/features/<feature>
  routes.ts                 `export const routes = new Hono<AppEnv>()…`: mounted at /api/<feature>, with session
  publicRoutes.ts           `publicRoutes`, the same without session (sign-in, Privacidad's contact and the employee's receipt page, ADR-0063)
  onStart.ts                `onStart({ db, clock, filesDir })`, run once after migrating, before serving; what waits on
                            another service it returns as an `AfterListen`, run in the background once serving
  <action>.ts               one operation that writes per file (chargeSale.ts)
```
- Routes, start tasks and migrations are found by glob: a feature adds files, never edits `server.ts`.
- Requests: `GET /api/<feature>/<screen>` returns the screen's `XData`; `POST /api/<feature>/<action>` takes the
  user's intent (ADR-0028). Bodies are validated with `await validBody(c, xSchema)`
  (`@modules/request-guard/server/validBody`: 400 `invalid_body` without the shape expected, which no screen sends and
  opens a security anomaly; 400 `invalid_value` for a value out of its bounds) against the Valibot schemas of
  `src/shared/<feature>/schemas.ts`; `types.ts` takes their types with `InferOutput`. Every text has a maximum
  length, every number a finite minimum and maximum and every list a maximum (RNF-30; `@shared/bounds`: `idSchema`,
  `boundedText`; what somebody types takes its maximum from `textLimits`, in the schema and in the field's `maxLength`;
  a regex or a check over typed text says so with `typedText`); `app/boundedBodies.test.ts` walks them all with the module's `unboundedFields`. Answer JSON, never an empty 204 (the saved answer of the Idempotency-Key replays it).
- Uploads: one `POST /api/<feature>/<thing>` per file that answers `{ file: await saveFile(c, ["webp"]) }`; the
  action then names the files it uses (feedback: `shot`, then `send`).
- Every request goes through, in order (`server.ts`): health (`/api/health`), frontend files, body ≤ 100 KB,
  `X-Api-Version` (426), `Origin` = own host on anything but GET (403), `Cache-Control: private, no-store` on every
  answer but the event channel and the files (RNF-29), public routes, `__Host-session` (401), `Idempotency-Key` on
  actions (400 without it, saved answer for 24 h, 409 while the first try runs or if it was left without one), feature routes. The common checks
  are the request-guard module's (ADR-0054); `app/requestGuard.ts` sets them up with what is Ferrebress's own (the
  contract version, the kinds of file, the session, `confirm_needed`). Errors:
  `throw new ApiError(status, code, message)` (`@modules/request-guard/server/apiError`) → `{ code, message }`;
  anything else is a 500 answered by the module's `answerError` (no try/catch in the features).
- Audit (ADR-0050): every route that is not `GET` gets `audit("<f>.<what>", { edits: [...] })` right after its `allow`:
  a type of action declared in `src/shared/<f>/auditTypes.ts` (`auditTypes`, joined by glob in
  `@shared/audit/auditTypeCatalog`) and the tables the person changes by hand, declared in
  `src/backend/<f>/auditTables.ts` (`auditTables`, joined in `app/auditTables.ts`; every column in
  `personal`, what names a customer or a supplier and any free text that may, `notPersonal`, `secret` or `ignore`). A `GET` that does an action (Google's returns) gets one too, and so do the sign-in's public routes
  that are actions (the sign-in module leaves the session in the context). A step that only prepares an action (a
  WebAuthn challenge, Google's address, the computer's code and its wait, a capture uploaded before a report) gets
  none: the action it prepares has its own. The handler has no audit code but `auditSummary(...)` when the system
  changes more than what was touched, when the result decides the type, or with `rejected: "<code>"` when a refusal
  is no error answer (a redirect, «Cancelar»). A phrase names a target with `@shared/audit/targetName`. What changed nothing leaves no entry (`isStep` when it does count), and
  refusals only up to `auditEmptyPerHour`: past it, and an entry that cannot be written, go to Anomalías (`app/auditTrouble.ts`).
  An action with `allow.signedIn` alone that saves something also gets `accountCap({ perHour, perDay? })`, from `securityLimits`,
  (`app/accountCap.ts`), after its `audit`: `accountCap.test.ts` walks them all.
  `app/audit.ts` is the one file that plugs the module in (`audit`, `auditSummary`); reads, start and daily tasks,
  backups and seeds are never recorded.
- Context: `c.var.db`, `c.var.clock()` (never `new Date()`: tests fix the clock), `c.var.session`
  (`userId`, `email`, `device`), `c.var.recordMetric(name, value)` (a sample of an RNF-20 indicator: `catalog.bytes`,
  `time.photoRead`, ADR-0024). Business day: `businessDay(c.var.clock())`, Argentina's (ADR-0023 §5); its time,
  `shopClock`; as a screen says it, `whenText` («Ayer, 17:25») or `importedWhen` («Hoy, 09:12», «02/12»), in `app/`.
  Ids: `newId(c.var.clock())`, UUID v7.
- Contract change that breaks old clients: raise `src/shared/api-version.ts` (ADR-0041 §3).
- Tests: `const { request } = await testApp()`, or `seededApp()` with the common invented data (`seededAt`); the
  event channel of another device, `app/eventsFixtures` (`addSession`, `openChannel`, `eventText`).
  `request(path, init)` is signed in with the right Origin, API version and a new Idempotency-Key (an empty header
  value leaves it out); a POST is `postJson(body, headers)`. A feature's `<f>Fixtures.ts` adds only what is its
  own. `testApp({ routes })` adds made-up routes. The security test walks every `routes.ts` route by itself.
- `deploy/` holds everything about deploying; a provider's own in `deploy/<provider>/` with its README. No
  secret nor anything that identifies the machine (IP, host names, domain, admin users, other apps): passed at
  install or kept in the server's `env`. Generic and app-specific apart: everything of this app (name, ports,
  health, data, database, caps, headers) lives in `deploy/app.conf`, the Caddy site, the Dockerfile, `env.example`
  and `app-setup.sh`; no generic script names the app (`deploy/README.md`, «Usar esta carpeta en otro proyecto»).
  Scripts: bash, `set -euo pipefail`, idempotent, non-interactive, pass `shellcheck -x` (`pnpm checks`, with the
  tests of the install, `install-caddy.sh`, `ntfy-listen.sh`, `switch.sh`, `signature.sh` and `backup-restore.sh`, each also run for
  another app, `deploy/test-kit.sh`); `tools/ci/` (what a range of commits changed, for the workflows; the audit
  of dependencies installed from an address) too, tested with `node --test`; on the shared machine they only add
  (a Caddy site imported, firewall rules inserted; with `--sin-caddy` no Caddy at all: nothing in the app may count on the web
  server in front, ADR-0068), never replace nor touch other users, containers or services,
  and root never writes inside the app user's home itself (`as_app`, `write_as_app`; `deploy/README.md`).

### Database
- All queries through Kysely, written in the operation that needs them (no repositories). `sql`,
  `better-sqlite3` and `pg` only in `db/`; SQLite specifics only in `dialect.ts`, each marked
  `// non-portable: <PostgreSQL equivalent>` (ESLint).
- Migrations: Kysely's schema builder; name `<yyyymmddhhmm>_<feature>_<what>.ts` (a module's: `<module>_<what>`, in
  `src/modules/<module>/migrations/`, joined by `db/migrationFiles.ts`, which passes them `strictTable()` as their
  `tableEnd`); they export `up` only; column
  types only `"text"` and `"integer"`; every table `.modifyEnd(strictTable())`; no `REAL`, autoincrement, rowid nor
  raw SQL (`pnpm checks`). They run at start, all pending ones in one transaction. A merged migration never
  changes: a new one fixes it. From production on, only migrations that add (tables, columns with a default,
  indexes) go in during service hours (ADR-0021 §3). Table types by hand in `db/tables/<owner>.ts` (`common.ts` for
  what every feature uses; a module's, in its own `server/tables.ts`, joined in `db/schema.ts`); `db/tableListFixtures.ts` lists every table and `db/tables/<owner>.test.ts` checks its columns.
  No database defaults: every insert writes every column.
- Backups (ADR-0048 §4): a new table is classified in the PR of its migration, one line in
  `backup/tableKinds.ts`: `business` (a datum of the store, restored with the backup) or `technical` (state of the
  server, emptied in every backup); `tableKinds.test.ts` fails while it is missing.
- Column names carry their unit (ADR-0023): `amount_cents` (totals, payments, cash), `list_price_e4` (ten-thousandths
  of a peso: list, unit and offer prices, costs), `markup_e2` (hundredths of a percent: markups, VAT, discounts,
  surcharges), `quantity_milli` (thousandths of the unit: quantities, stock), `cost_usd_e6`, `duration_ms`; instants
  `*_at` (ISO UTC text), business days `day`/`*_day` (`YYYY-MM-DD`), months `month` (`YYYY-MM`); booleans `is_x` as
  0/1; JSON in a text column only for data nobody queries (`anomaly.data`, `discount_chain`).
- Parameters: `param` holds only the changed ones, in `value_e4` (ten-thousandths of the parameter's unit); the rest
  keep their initial value of `@shared/admin/paramCatalog`. Anomalies: `anomaly.type` is an `AnomalyType`
  (`@shared/anomalies/types`), opened once per `key` with `openAnomaly`; its `data` has the shape its kind declares in
  `@shared/anomalies/kinds/<area>AnomalyKinds.ts` (the copies', `@shared/backup/backupAnomalyKinds.ts`), joined in `anomalyCatalog` (`openAnomaly` takes a `TypedAnomaly`,
  Anomalías reads it with the same schema). Only `backend/app/anomalies.ts` and the glue over the module
  (`openAnomaly`, `closeAnomaly`, `openAnomaliesOf`, `recordFailure`, `recordSuspicious`, `backend/anomalies/`) import `@modules/anomalies/server`, besides
  `db/schema.ts` (its `AnomalyTables`) and `app/requestGuard.ts` (which answers its `AnomalyError`). A
  background task that fails calls `recordFailure(run, { where, error })` next to its `console.error` (RF-AN-05; a 500
  and a refusal of `suspiciousCodes` go by themselves, `app/requestGuard.ts`), outside any transaction; a new route
  gets its words in `backend/anomalies/requestWords.ts` (its test walks them all). A
  use case's test reads what it opened back as the screen shows it (`app/shownAnomalies`). Users are never deleted
  (`removed_at`): what they did keeps saying who (ADR-0023 §6).
- Invented data: `db/seed/common.ts` (ids in `commonIds.ts`) runs first, then each `db/seed/<feature>.ts`
  (`export const seed = async (db, clock)`), which adds what it needs and never relies on another feature's seed.
  `seedFile()` fills a database without users (`pnpm dev:full`, end-to-end tests).
- Writes with several writers (ADR-0022 §5), always in `db.transaction().execute(async (trx) => …)` (SQLite opens it
  with BEGIN IMMEDIATE):
  ```ts
  // Add or subtract: in SQL, never read-compute-write in JS.
  await trx.updateTable("product").set((eb) => ({ stock_milli: eb("stock_milli", "-", quantityMilli) }))
    .where("id", "=", productId).execute();
  // Change of state: conditioned on the state it comes from; 0 rows touched = someone else got there first.
  const { numUpdatedRows } = await trx.updateTable("purchase_order").set({ status: "received" })
    .where("id", "=", orderId).where("status", "=", "sent").executeTakeFirstOrThrow();
  if (numUpdatedRows === 0n) throw new ApiError(409, "order_not_sent", "…");
  // Correlative number: increment and read in one statement.
  const { value } = await trx.updateTable("counter").set((eb) => ({ value: eb("value", "+", 1) }))
    .where("name", "=", "order").returning("value").executeTakeFirstOrThrow();
  // Read, then write (debt, cash): read with forUpdate() from dialect.ts inside the same transaction.
  const account = await forUpdate(trx.selectFrom("account").select("debt_cents").where("id", "=", id))
    .executeTakeFirstOrThrow();
  ```
  The PR lists every write that reads before writing and the pattern it uses.
- Avisos por permiso (ADR-0047 §9, ADR-0056): a use case leaves one with `openNotice(db, { kind, params, now })`;
  its kind, declared in its area's group (`@shared/<f>/<f>NoticeKinds.ts`, joined in `@shared/notices/noticeKinds`),
  says the permission to see it, its place (`NoticePlace`) and its text. Each screen asks
  `noticesOf(db, { permissions, now, places })` for its own places only and draws them with
  `domain/PermissionNotices` (`notices`, `place` by props); they stop showing after `noticeDays`, counted on read.
- Services' secrets (ADR-0049 §3): only through `app/secretFiles.ts`, one file each in `data/secrets/`
  (`secretsDirOf(filesDir)`, folder 700, files 600; `writeSecret` renames a temporary file, `deleteSecret`), never in
  the database. A new one is a line of its list, with its env fallback; `readSecret` reads the file and, if there is
  none, env. The value never goes to a log, an error nor an answer.
- Shared by several features in `app/`: `personName` (who acted, in a notice: the Google name, never the email), `openAnomaliesOf` (the open anomalies of the kinds the person sees, Reportes and the menu),
  `countSales` and `countProgress` (Inventario's progress, also in Reportes), `githubIssues` (the parser
  requests' issues: open, closed, comment; RF-LP-04), `readShopHours` (the shop's hours: Administración and the
  copies) and `shopHoursChanged` (`listen` once at start, `emit` after saving the hours commits: the copies' timer
  arms again; RF-CF-09).
- A write that calls `bumpCatalogVersion` calls `events.sendAll("catalogChanged", { version })` once its transaction
  commits (ADR-0029 §3), never inside it.

## A new screen with permissions («Una pantalla nueva con permisos», ADR-0047)
What to write, and what catches each omission. Nothing changes in `src/modules/access/`, Roles, Administración or the
database: Roles shows the catalogue as it is, and a role stores only ids.
1. **`docs/requerimientos/permisos.md`:** the screen's rows (id, name, what it lets do, `needs`). Missing or different
   from the code: `shared/roles/permissionCatalog.test.ts`.
2. **`src/shared/<f>/permissions.ts`:** the same rows as `PermissionDeclaration[]`; found by glob. A `needs` that does
   not exist, a repeated id or a cycle: `buildCatalog` throws (the server does not start, and the same test fails).
   The permission is the unit (ADR-0064): nothing asks for a role by its id or name; `pnpm checks` fails (`tools/checks/roleIds.mjs`).
   Which of the roles that come with the installation starts with it: `shared/roles/factoryRoles.ts` (new installations only) and the
   column «De fábrica».
3. **`allow(...)` first in every route** of `src/backend/<f>/routes.ts` (`allow.anyOf` for what several screens share,
   `allow.signedIn` for what anyone may do). Missing: `backend/app/security.test.ts` (it also asks 403 without roles).
4. **`audit("<f>.<what>", { edits })` right after the `allow`** of every route that is not `GET` («Audit» above), its
   type in `src/shared/<f>/auditTypes.ts` with an icon no other type has, and its tables in
   `src/backend/<f>/auditTables.ts`. Missing: `backend/app/auditedRoutes.test.ts`, where a step that only prepares an
   action is listed with why; an undeclared type or table, or a repeated icon: the server does not start.
5. **An event:** its permission in `backend/app/eventPermissions.ts` (a `Record` of every `ServerEvents` name: the type
   check fails without it).
6. **The menu entry** (`app/menu.ts`): `permissions`, the ones its screen's `GET` asks for (`[]`: anyone; `isForAnyone`: anyone too, who sees
   without them only what is their own, as in Sugerencias). Without it the
   type check fails; an id that is not in the catalogue, or a screen of permisos.md that no entry opens:
   `app/menu.test.ts`. The menu, the first screen and «No tenés permiso para ver esta pantalla.» follow from it; a
   screen opened from a list (`parent`) takes its list's. What is used now and then is a tab of its section, not an
   entry of the menu (docs/ux/lineamientos.md «Qué va en el menú»): the system's, one line in `app/administrationSection.ts`.
   Never tabs inside a tab: its parts are sections of the screen (`domain/CardSection`). A screen whose address moves
   for some people goes in `app/movedScreen.ts`.
7. **One `canDo(id)` per action** (`@domain/Access/canDo`), where the action is drawn: without the permission it is
   not drawn, never disabled (a domain piece checks its own action once, for every screen). A link or a «Ver» to
   another screen asks for that screen's permission. A rule in a store's `.ts` gets its case in the store's test, with
   `myPermissions.value = new Set([...])` (`@domain/Access/myPermissions`); a screen, in an end-to-end test with a
   user that lacks it (`tests/e2e/permissions.spec.ts`).

A screen with something typed and not saved declares it with `useUnsaved(() => …)` (`@lib/router/useUnsaved`): leaving it any
way asks «¿Descartar los cambios?» (RF-GE-13, `lib/router/leaveGuard.ts`). Its own ways out that lose it go through
`leaveGuard.leave(go)`.

## Numbers (RF-CF-03, RF-CF-17, ADR-0049 §6)
- A business number (a price, a threshold, a day count, a schedule) is a parameter of Administración, with its
  initial value, minimum and maximum (`src/shared/admin/paramCatalog.ts`).
- A security number (one that, weakened, puts access or data at risk: session and confirmation windows, sign-in
  attempts, QR codes, size caps, flood caps) lives in `src/shared/security/securityLimits.ts`, the security
  configuration file: one entry per number, with its name and a one-line purpose. Never inline, never in
  Administración nor in `param`. It changes by PR, so it has no minimum or maximum. Server and screens read the same
  entry; a module of `src/modules/` gets it from the host. It never holds secrets, hosts or addresses.
- A business setting with a security floor (the backup settings, ADR-0048 §8; the audit years and chain-check days,
  RF-AU-16) stays in Administración with its exclusive permission and confirmation, but its minimum and maximum live
  in `securityLimits.ts`, one entry each with name and purpose.
- What lives in `deploy/` stays there (ADR-0049 §5). Classes of each number: `docs/analisis/inventario-de-numeros.md`.

## Domain glossary (Spanish spec → code)
| Spec | Code |
|---|---|
| Venta / Vender | sale / sell |
| Venta en curso guardada (en el dispositivo) | `keptSale` |
| Revisar precios (antes de cobrar) / Precio que cambió | `checkPrices` / `newPrices` (`price_changed`) |
| Lo que forma el precio | `PriceFacts` |
| Debajo del costo | `isBelowCost` / anomaly `belowCost` |
| Descuento del proveedor lejos del habitual | `usualDiscount` / anomaly `supplierDiscount` |
| El precio cambió mientras se cobraba | anomaly `priceChangedAtCharge` |
| Venta diferida (en papel) | paper sale (`sale.is_paper`) |
| Renglón (de venta/pedido) | line |
| Cobrar / Cobro | charge |
| Medio de pago | paymentMethod |
| Factura A / B | invoiceType `"A"`/`"B"` |
| Lista de precios / Planilla | priceList / sheet (`supplier_sheet`) |
| Proveedor | supplier |
| Producto provisorio | provisionalProduct |
| Costo / Base del precio | cost / priceBase |
| Ganancia (%) | markup |
| Precio a mano | manualPrice |
| IVA: la alícuota de un producto / la general, de Administración / cuál era en un momento / cuánto hay en un precio | `vatRate` (`vat_rate_e2`) / param `vat`, `is_vat_general` (`generalVat`, `changeGeneralVat`, `general_vat_change`) / `vatRateAt` / `vatWithin`, `vatByRate` |
| Paso de venta (del producto, o de su unidad en Administración) | `saleStep` (`sale_step_milli`) / `saleStepOf`, `unitSteps` |
| Unidad de venta, elegida por una persona / Lo que trae lo que dice la lista / En qué está una cantidad ya escrita / El precio de lo que dice la lista | `SaleUnit`, `ChosenUnit` (`changeSaleUnit`, `changeUnit`) / `content` (`unit_content_milli`) / `SoldBy` (`contentFor`, `productUnits`, `soldByOf`) / `listedPrice` (`listedPriceOf`) |
| Stock mínimo | minStock |
| Sugerido por stock mínimo | `SuggestedProduct` |
| Ubicación (en el local) / Ubicación y mínimo | location / stockPlace |
| Dar de baja / Baja / Motivo de baja | writeOff / `writeOffReasons` (`@shared/product`) |
| Cambios de un producto desde una pantalla (código, foto, %, ubicación, baja) | productEdits (`domain/ProductEdits`) |
| Discontinuado / No vendible | discontinued / notForSale |
| Ficha (de un producto) | productFile |
| Inventariado / Sin contar | counted / uncounted |
| Conteo | stockCount |
| Pedido | order (purchase order to a supplier; table `purchase_order`) |
| Número de pedido («P-0045») / Fecha esperada | `orderCode` / `expectedOn` |
| Borrador / Enviado / Recibido parcial / Recibido | `draft` / `sent` / `partial` / `received` |
| Descuentos uno sobre otro («10+5+3») / Descuento real / Propio de un renglón / Corregirlos | `DiscountChain` (`discounts`, `parseChain`, `chainText`; columna `discount_chain`) / `chainE2` (`discount`, `discount_e2`) / `line.discounts` (null: los del pedido) / `correctDiscounts` |
| Pedido atrasado | `isOrderLate` / anomaly `lateOrder` |
| Pedidos que esperan mercadería (en el menú) | `awaitingOrders` (enviados o recibidos en parte) |
| Al pedido de PROVEEDOR (sumar un producto al borrador) | `addToOrder` / `saveToOrder` → `addToDraft` (`supplierDraft`) |
| Oferta (de la lista) | `Offer` |
| Recepción / Remito | receiving / deliveryNote |
| Lo que el pedido todavía espera / Lo que entra al stock | `awaitedLines` / `enteringLines` |
| Sacar una foto (en todas las pantallas) / con el celular, para la compu / de qué es | `PhotoWindow`, `LazyDocumentPhoto` / `askPhonePhoto` (events `photoAsk`, `phonePhoto`), `PhotoForComputer` (on the phone) / `PhotoPurpose`, `photoKinds` |
| Nombre leído de una foto (proveedor, cliente) | `onlyNamed` / `supplierNamed` |
| Factura de proveedor | supplierInvoice |
| Caja / Apertura / Cierre / Volver a abrir la caja | cashRegister / `openCash` / cashClose (`closeCash`) / `reopenCash` |
| La caja que se abre y se cierra sola / Cerrada sola, sin contar / Corregir el cambio | `cashForSale` (`openDay`, `closeCashAlone`; `opening_sale_id`, `auto_closed_at`) / `uncounted` (`CashUncounted`, `uncountedCash`, `cash_expected`) / `changeOpening` (`correctChange`) |
| Anular / Devolución (de una venta) | `voidSale` / `returnSale` (`sale_return`) |
| Hoja del cuaderno (ventas en papel) / Producto elegido de la lista | `NotebookPage` (`readNotebook`) / `PaperLine.productId` (`PaperProduct`) |
| Parecido (de lo anotado con un producto) / Los parecidos para elegir / «Para revisar», «Como la vez pasada» | likeness (`src/shared/likeness`, `alikeProducts`, `chooseAlike`) / `NotebookOption` (`offeredProducts`) / `NotebookMatch` `likely`, `remembered` |
| El producto de un renglón del remito / Los parecidos para elegir / «No es ese», «Cambiar» | `productMatch` (`isGuess`; `match: "likely"`) / `LineOption` (`domain/Alike`) / `leaveOption` |
| Lo que se recuerda de un texto del cuaderno | `paper_text` (`likenessKey`, `picksOf`, `rememberPicks`, `rememberedProducts`) |
| Quién vendió (quién cobró la venta) / Cargó (una en papel) | `seller` (`charged_by`, `daySellers`, `bySeller`) / `loadedBy` (`loaded_by`) |
| Cuenta corriente | account (customer credit) |
| Cliente / Bloquear | customer / `blockCustomer` |
| Cobrar la cuenta / Imputación / Compra saldada | `chargeAccount` / `imputePayment` (`account_imputation`) / `isPurchasePaid` |
| Lo que canceló un pago / Días sin pagar / Cobrado por mes | `coveredText` / `daysWithoutPaying` / `collectedByMonth` |
| Costo fijo / Categoría que no se borra («Otros») | fixedCost / `keptCategory` |
| Anomalía / Lo que guarda cada tipo | anomaly / the kind's `data` (`anomalyKindsById`, `TypedAnomaly`) |
| Tipo de anomalía / Cuántas veces pasó | `anomalyKind` (`declareKind`, `anomalyCatalog`) / `occurrences` |
| Permisos que ven algún tipo / que lo revisan / el que ve uno («Ver») / Cómo la revisa la persona | `anomalySeers` / `anomalyReviewers` / `anomalySeerOf` / `reviewMode` |
| Error inesperado en la pantalla / Otros errores de pantalla / Demasiados reportes de errores | `screenError` (`watchScreenErrors`, `takeScreenError`, `screenNames`: a new screen gets its name there) / `otherScreenErrorsKey` / `reportFlood` |
| Error inesperado en el servidor / Pedido que la pantalla no ofrece / Lo que hacía el pedido, en palabras | `serverError` (`recordFailure`) / `suspiciousRequest` (`recordSuspicious`, `suspiciousCodes`) / `requestWords` |
| Camino sugerido / el otro (de una anomalía) | `way: "main"` / `"other"` |
| Usar el precio de la factura | `keepInvoicePrice` (`invoice_cost`) |
| Volver a contar (pedido desde Anomalías) | `askRecount` (`recount`) |
| Vincular (un provisorio) / Producto sugerido | `linkProvisional` / `suggestedId` (`closestProduct`) |
| Pedir el lector nuevo / Muestra anonimizada / Descartar la planilla | `askParser` / `anonymizeSheet` / `discardSheet` |
| Pedido del lector: esperando / no se pudo reconocer | `parser_request_state` `waiting` / `notRecognized` (`parser_issue_number`) |
| Administración / Configuración | admin / settings |
| Deshacer | undo |
| Sugerencias | feedback |
| Reporte (error o mejora) | report (`feedback_report`) |
| Comentario (de un reporte) / Editar un reporte, «Editado por», «Ver el original» / «Nuevo» | `ReportComment` (`feedback_comment`) / `editReport`, `ReportEdit` (`feedback_edit`), `original` / `hasNews` (`feedback_seen`, `turn`) |
| Marcar una captura / Marca (a mano, flecha, texto) / Lo dibujado, con sus pasos | `MarkPicture` (`MarkShot`, in the report) / `PictureMark` (`line`, `arrow`, `text`) / `Drawing` (`drawings`) |
| Parámetro | param |
| Usuario autorizado | authorizedUser |
| Huella (desbloqueo diario) | fingerprint, unlock (`passkey`) |
| Sesión / Volver a entrar (sesión vencida) | session / signInAgain |
| Ingreso como módulo (entrar, desbloquear, confirmar y salir) | `signin` (`src/modules/signin/`) |
| Confirmar antes de un cambio de poder / Confirmación reciente | `confirm` (permiso), `confirm_needed`, `confirmAgain` / `session.confirmed_until`, `isConfirmed` |
| Código QR para entrar en la compu | computerCode (`computerCodes`, in memory) |
| Celular vinculado / Conectado | linkedPhone (`useLinkedPhone`, `LinkedPhoneLayer`) / presence |
| Escanear con el celular para la compu | `askPhoneScan` (event `phoneScan`) / `ScanForComputer` (on the phone) |
| Conectar el celular (desde «Escanear» o una foto) / Quitar el código | `phoneConnect`, `ConnectPhone` / `removeBarcode` |
| Buscar por voz / Escuchar una vez / De lo dicho a lo que se busca | `createVoiceSearch` (`VoiceField`, `VoiceButton`) / `listen` (`domain/Voice`) / `spokenSearches` (`@shared/voice`) |
| Catálogo en el dispositivo | deviceCatalog (`domain/DeviceCatalog`) |
| Versión del catálogo / «El catálogo cambió» | catalogVersion / `catalogChanged` |
| Identificador de la base (del catálogo en el dispositivo) | `databaseId` (tabla `database_id`, `renewDatabaseId`) |
| Importación (de una planilla) | import (`list_import`) |
| Historial de precios / Cambio de precio | priceHistory (`price-history`) / priceChange (`list_price_change`) |
| Receta (de una planilla) / Su motor / Las que vienen con la aplicación / Una versión guardada | `Recipe` (`src/backend/lists/recipe/`) / `runRecipe`, `checkRecipe` / `shippedRecipes` / `StoredRecipe` (`list_recipe`, `recipeStore`) |
| Duda de una planilla leída / Lo que espera / «Importar igual», «No importar» / «Ya está importada» | `importDoubts` (`importRules`) / `SheetWait` (`wait`) / `isSure` (`sure`), `discardWaiting` / `isSame` |
| Lector (de planillas), el de antes / La segunda lectura de una lista | parser / `SecondList` (`readerList`, o la segunda receta) |
| Camino de una planilla / Causa de una duda / Lo que contestó una persona | path (`lists/path/`, `sheet_path`) / `Cause` / `Ruling` |
| Planilla como la ve una persona / Rehecha con lo guardado | `SeenBook` / `rebuild` (`lists/seen/`) |
| Precio sin actualizar / Precio en duda / La fila del proveedor en la ficha | `is_price_kept` / `is_price_doubted` (`price_doubt`; `DoubtPill`) / `SupplierRow` (`domain/ProductRow`) |
| «Sin terminar» / La pantalla de una planilla sin terminar / Señalar la celda | `UnfinishedSheets` / `SheetPathScreen` (`usePath`) / `pointed` (`PathPiece`) |
| Cuántas planillas esperan una respuesta (en el menú) | `unansweredSheets` (`domain/Lists`) |
| Con IVA / Sin IVA | isWithVat |
| Precio simbólico | symbolic (param) |
| Lectura de fotos / Lectura usada / Tope de gasto | reading (`readPhoto`) / `readingUsedSchema` / aiMax, aiSpend |
| Lectura en vivo (una etapa, un elemento terminado, su vista previa) / Una acción que se ve mientras se hace | `ReadingStage` (`readPhoto(…, onStage)`, `documentPreview`, `listReader`) / `liveAnswer` (`tell`), `sendLive` |
| La hoja del cuaderno mientras se lee: en qué va / sus ventas en la planilla | `LiveStage` (`domain/LiveReading`) / `seen` (`paperOnSheet`) |
| El remito mientras se lee: cada renglón / cómo quedó / lo que salió por ser de otro remito | `SeenNoteLine` (`noteOnSheet`) / `NoteSheet` / `dropped` |
| La foto que llena un formulario (factura, comprobante) / en qué va | `formReading` / `FormStep` |
| Dejar de leer / Dejar lo leído / El mismo renglón leído de nuevo / «Puede estar repetida» | `stopReading` / `keepRead` / `sureTwins` / `mayRepeat` (`mayBeRepeated`) |
| Proveedor de IA / Modelo / Final de la clave / Cada intento y sus fallas | `aiProviders` (`aiAdapters`) / `aiModels` / `ending` (`secretsScreenOf`) / `ai_attempt` (`ReadingOutcome`, `AiFigures`) |
| Indicador (métrica) | metric |
| Versión nueva (de la aplicación) | oldVersion (`HttpError` kind, 426) |
| Rol / Permiso / Permisos que necesita | role / permission / `needs` |
| Rol fijo / SuperAdministrador / Administrador | `fixedRole` (`FixedRole`) / `superAdmin` / `admin` |
| Permiso exclusivo (solo del SuperAdministrador) | `exclusive` |
| Qué puede hacer una persona, y qué rol se lo da | `userAccess` (`accessOf`, `GET /api/admin/userAccess`; event `userAccessChanged`) |
| Catálogo de permisos | `permissionCatalog` (`buildCatalog`) |
| Auditoría / Tipo de acción / Entrada / Destino / Resumen | `audit` / `auditType` (`auditTypeCatalog`) / `entry` / `target` / `auditSummary` |
| Los permisos de quien entró / Puede hacerlo / Primera pantalla | `myPermissions` / `canDo` / `homeScreen` |
| «Sin permiso» / «Sin roles» (avisos) | `Lacking` `screen` / `noRoles` (`lackingOf`) |
| Aviso por permiso / Tipo de aviso / Días que se muestra | `PermissionNotice` (`permission_notice`, `openNotice`, `noticesOf`) / `noticeKinds` / `noticeDays` |
| Copia de seguridad / Tipo de copia (frecuente, diaria… hecha a mano) / Ambiente | backup / `BackupCopyKind` / `BackupEnvironment` (`BACKUP_ENVIRONMENT`) |
| Google Drive de las copias (primero, segundo…) / En qué Drive está una copia, o por qué no llegó | `driveSlots`, `driveName`, `drives.ts` (`backup_drive`, `backup_drive_more`) / `backup_drive_copy` (`copyPlaces`, `keptCopies`) |
| Copia completa / incremental / La completa que necesita / Armarla entera para restaurar | `.db.gz` / `.inc.gz` (`packIncremental`, `pageDelta`) / `base` (`baseFor`, `base_name`) / `wholeCopy` |
| Recuperar una copia / preparar / volver atrás | `recovery` (`prepareRecover`, `confirmRecover`), `databaseOrder` / `RecoverPlan` / `prepareBefore` |
| Lo máximo que se puede perder (RPO) / En cuánto hay que volver a andar (RTO) / Archivos que van con las copias / Cuánto ocuparía | `backupEveryHours` / `backupTestSlowMinutes` / `backupFileKinds` (`sendFiles`, `backup_drive_file`) / `estimateSpace` |
| Ambiente de una instalación (también preproducción) / De cuál restaura / «Este ambiente no hace copias» / Bajar una copia | `InstallEnvironment` (`installEnvironmentOf`) / `restoredEnvironmentOf` / `noCopies` (`BackupConnection`) / `bajar` (`downloadCopy`) |
| Qué instalación es, para la pantalla (la del negocio o pruebas, preproducción, desconocida) / Quién puede hacer qué ahora, para restaurar | `installation` (`usual`, `preproduction`, `unknown`; `installationNow`) / `accessNow` (`readAccessNow`) |
| Operación de copia (copia, prueba de restauración, restauración, alerta) / Una sola a la vez | `backup_run` (`BackupOperation`) / `startBackupRun` (`busy`) |
| Ajustes de las copias | `backupSettings` (`readBackupSettings`, `backupSettingRange`) |
| Motivo de una falla de las copias / Alerta | `backupReasons` (`reportBackupProblem`) / operation `alert` |
| Conexión con Drive / Marca de la carpeta | `backup_drive` / `install_id` |
| Horario del local / Abre, cierra / Cierre de un día | `shopHours` (`ShopHours`, `readShopHours`, `saveShopHours`) / `opens`, `closes` / `shopClosingOf`, `nextShopMoment`, `isShopOpen` |
| Cliente de Google Drive (la frontera angosta) / Drive inventado de las pruebas | `openDrive` (`driveClient`, `DriveError`, `driveMark`) / `fakeDrive` (`backup/drive/driveFixtures`) |
| Correo del negocio / Uso (para qué se manda) / Cómo terminó un correo | mailer (`sendAppMail`, `mailAccount`) / `mailUses` (`MailUse`) / `MailState` (`mailStateText`) |
| Mandar el recibo / Su enlace / A quién avisarle al anular | `mailReceipt` (`receiptMails`, `ReceiptMail`) / `payslip_link` (`makeLink`, `openLink`, `SentLink`) / `warnTexts` |
| Celular vinculado (de un empleado) / Vincular, desvincular / La página del empleado | `LinkedPhone` (`payslip_phone`, `phoneKeys`) / `linkPhone` (event `employeePhone`), `removePhone` / `receipt-page` (`recibo.html`, `receiptPageGuard`, `privatePageHeaders`) |
| Claves del proyecto de Google del Gmail / Conectar y desconectar el Gmail del negocio / Permiso cortado por Google | `saveMailClient` (`gmailClientId`) / `mailConnect` (`finishMailConnect`, `disconnectMail`; vuelta `MailConnectResult`) / anomaly `mailCut` |
| Copias configuradas en el servidor / Conectar y desconectar Google Drive / Estado de conectar | `backupConfigOf` / `driveConnect` (`finishDriveConnect`, `disconnectDrive`; vuelta `DriveConnectResult`) / `driveConnectStates` (`googleReturnStates`) |
| Drive cortado por Google (`invalid_grant`) / Google inventado de conectar | `copyFailed` (motivo `accessCut`, borra el token) / `fakeGoogle` (`backup/driveConnectFixtures`) |
| Hacer una copia / La toma (solo los datos del negocio) / Una copia a medias al arrancar | `runCopy` (`CopyOutcome`, `prepareCopy`, `sendCopy`) / `takeSnapshot`, `snapshotFacts` (`db/backupSnapshot`) / `freeInterrupted` (motivo `interrupted`) |
| Prueba de restauración / Las dos copias que prueba / Comprobar una copia bajada | `runRestoreTest` (`TestOutcome`) / `testedCopies` (`copyWords`: «La copia anual de 2027») / `checkCopy` (`data/restore-test/`) |
| Quién pide la copia (en el horario, la de cierre, a mano) / El tipo de cada copia / Retención / Lo que sigue a una copia buena (copias que faltan, rearmar `backup_run`, la papelera) | `CopyRequest` (`frequent`, `closing`, `manual`) / `copyKindOf` (`pastRuns`) / `retention` (`keepOf`, `surplusOf`, `annualUntil`) / `tidyDrive` (`compareDriveCopies`, `trimCopies`); avisos `noticeAnnualSoon`, `noticeSafekeep` |
| Restaurar por SSH (`lista`, el simulacro `probar`, restaurar, `desde-archivo`) / Lo que hace la aplicación al restaurar / El aviso al arrancar | `deploy/backup-restore.sh` → `backupRestore.js` (`restoreCommand`, `restoreOrderOf`; `drillRestore` en `data/restore-drill/`) / `prepareRestore` (`restoreProblem`, `fetchCopy`; fila `restore` con `is_notified` 0, en `data/.restore/`) / `restoreNotices` |
| Estado de «Copias de seguridad» / Hacer una copia ahora / «Ya se está haciendo una copia» / La pantalla se pone al día | `backupOf` (`runsShown`, `driveShown`, `nextShown`, `settingsShown`) / `copyNow` (`startCopy`) / `isAlreadyRunning` / event `backupChanged` |
| Datos públicos (el correo de Privacidad, el proyecto de los pedidos de lector) / Su copia inicial desde `env` / Su lectura | `PublicData` (`contactEmail`, `issuesRepo`; `publicSettings`, `PublicSettingId`; tabla `public_setting`) / `admin/onStart.ts` / `publicSetting` (`backend/app/`) |
| Claves de servicios (permiso) / Una clave de la pantalla (su archivo, su variable de `env`, su largo máximo) | `secrets.manage` / `secretCatalog` (`SecretId`, `declareSecrets`; `@shared/secrets`) |
| Cargada, en la configuración del servidor, sin cargar / Prueba antes de guardar y su rechazo / Su tiempo máximo | `SecretState` (`loaded`, `server`, `missing`) / `SaveSecretAnswer` (`SecretRefusal`: `rejected`, `noAccess`, `unproven`, `unreachable`, `needsRepo`) / `secretTestSeconds` (`secretSettings`) |
| Vencimiento de una clave (lejos, un mes, una semana, vencida) / Su anomalía | `SecretExpiry` (`stage`: `far`, `soon`, `last`, `past`; tabla `secret_expiry`, `app/secretExpiry.ts`) / anomalía `keyExpiring` (`secretAnomalyKinds`), `secretExpiryNoticeDays` |
| Aviso de una clave cargada, reemplazada o borrada | `secretLoaded`, `secretReplaced`, `secretDeleted` (`secretNoticeKinds`, lugar `secrets`) |
| Procesos / Diagrama / Participante / Carril / Compuerta / Anotación | `processes` / `diagram` / `participant` / `lane` / `gateway` / `annotation` (`@modules/bpmn`) |
| Ver, cambiar y borrar procesos (permisos) / Un diagrama cambió | `processes.view`, `processes.edit`, `processes.delete` / event `processesChanged` |
| Guardar el mío como copia / Versiones anteriores que se guardan / Tamaño, elementos y lugar total | `POST /save?copyOf=` (`copyName`, `createDiagramFromXml`) / param `diagramVersions` / `diagramBytes`, `diagramElements`, `diagramsTotalBytes` (`processLimits`) |
| Los elementos que el editor no dibuja, en palabras | `unsupportedElementsText` («evento de tiempo (2)») |
| La marca de las flechas / Las zonas por donde anda / La ventana de arriba | `mark` / `zone` / `topLayer`, `openLayer` (`@modules/keyboard-navigation`) |
| «Otras cosas» / Lo que borra o quita / Las letras del menú | `more` (`openMore`, `moreNow`) / `data-danger` / `menuLetters` |
| Atajo / Su tecla / La tecla de fábrica / Sin tecla | shortcut (`data-shortcut="sell.charge"`) / `keys` / `keyTable` (`domain/Shortcuts`) / `keys: null` |
| Los atajos de una persona / Uno que cambió / Los que puede usar | `Shortcuts` (`user_shortcut`) / `Choice` / `myKeyTable` |
| Cambiarlas de lugar / Volver a como viene / Esperando la tecla nueva | `swapKeys` / `reset`, `resetAll` / `waiting` (`captureKey`) |
| Lo que falta o está mal en un formulario / Por qué un botón está apagado / Un sí o no en su renglón | `FormProblem` (`problems`) / `offWhy` / `AnswerRow` (`yesNo`) |
| El botón principal de una ventana / Solo lleva el cursor al botón | `data-shortcut="window.main"` / `isToButton`, `data-shortcut-ask` |
| Recibo de sueldo | payslip (`src/modules/payslip`) |
| Pantalla completa (de un documento; de la hoja de un recibo) | `FullScreen` / `FullSheet` |
| Remunerativo / No remunerativo / Descuento / Contribución (del comercio) | `taxable` / `nonTaxable` / `deduction` / `employer` (`LineKind`) |
| Bruto / Neto, en mano / Lo que le cuesta al comercio | gross / net / cost |
| CUIL, CUIT | taxId |
| Concepto (del recibo) / Forma de la cuenta / Valor con fecha | `Concept` / `Form` / `DatedValue` |
| Novedades del mes / Falta / Feriado trabajado | `MonthNews` / absence / holiday |
| Básico / Antigüedad / Asistencia y puntualidad / Incremento y Recomposición no remunerativos | basic / seniority / attendance / `raise`, `recovery` |
| Aportes y contribuciones / Rubro (del costo) / Mínimo y tope de la base | dues (`commerceDues`) / `CostGroup` / `floor`, `cap` (`heldBase`) |
| Sueldo acordado / Diferencia con el convenio / A cuenta de futuros aumentos / Adicional voluntario | `AgreedPay` / `agreedExtra` / `onAccount` / `voluntary` |
| Tareas que el convenio paga aparte / Datos imposibles | `SpecialTasks` / `FactProblem` |
| Dato del contador / Propuesto, sin confirmar / Lo que falta completar | `SettingId` / `proposed` / `PendingDatum` |
| Corrección / Lo calculado | `corrections` / `calculated` |
| Escala / Categoría / Cómo se cuenta (lo que elige el contador) | `commerceScale` / `Category` / `CountingChoices` |

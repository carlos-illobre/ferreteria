# ADR-0055 — Kit de pantallas: módulos reutilizables `src/modules/ui-kit/` (piezas, tema, marco) y `src/modules/es-ar/` (textos y días)

- **Estado:** Propuesto
- **Fecha:** 2026-12-20
- **Requerimientos relacionados:** Constitución 2.1.2, 12.4, 12.8; RNF-02; RF-GE-01 a RF-GE-05, RF-US-14, RF-US-22,
  RF-US-24, RNF-08; ADR-0006, ADR-0007, ADR-0008, ADR-0009, ADR-0011, ADR-0012, ADR-0013, ADR-0014, ADR-0016,
  ADR-0046, ADR-0047, ADR-0052

## Contexto
- La Constitución (12.8) pide que lo reutilizable en otros proyectos quede separado de lo propio del producto. El
  modelo es `src/modules/access/` (ADR-0047): una carpeta que otro proyecto copia leyendo solo su README, que no importa
  nada de Ferrebress y que recibe lo que necesita por funciones y tipos.
- Hoy las piezas de pantalla viven en `src/frontend/lib/`, que ya no conoce el negocio (ESLint: `lib` no importa
  `domain`, `app`, `features` ni `shared`, salvo `@shared/dates` y `@shared/money`). El marco (menú lateral en la
  computadora, barra de abajo en el celular, ADR-0009) vive en `src/frontend/app/frame/` y sí lo mezcla con el negocio:
  permisos, sesión, demo pública, reportes, teléfono vinculado.
- Lo que se lee del código (imports reales):
  - `lib/ui` (79 carpetas: 100 `.tsx`, 50 `.ts`, 73 `.css`, `index.ts`) importa solo `preact`, `@preact/signals`,
    `lib/theme`, `lib/motion`, `lib/format`, `lib/storage`, `@shared/dates`, `@shared/money` y, una vez,
    `@lib/http/HttpError` (`Toast/saveOrRetry.ts`, para reconocer «la persona no confirmó», RF-US-29).
  - `lib/theme` importa solo `lib/storage`; `lib/format/countText.ts` importa `@shared/money/formatThousands`.
  - `lib/store`, `lib/storage` y `lib/motion` no importan nada fuera de sí y de Preact; `lib/router` usa `preact-iso`.
  - `lib/events` abre `/api/events`: es el canal con el servidor (ADR-0030), no una pieza de pantalla.
  - `@shared/dates` y `@shared/money` los usan también 47 archivos del servidor y las reglas de `src/shared`.
- Hay 330 capturas aprobadas (`tests/visual/__screenshots__/`), que corren en cada PR. La primera carga mide 73,2 KB
  gzip (límite 100 KB, ADR-0006, `pnpm size`).
- `src/modules/*` hoy: `shared/` (valibot), `server/` (kysely, hono), `migrations/` y `client/` (TypeScript con el DOM,
  **sin framework**, que importa solo a sí mismo y a su `shared/`; el primero es el de Anomalías, ADR-0052 §7). Un módulo
  no conoce a otro; la cobertura de `src/modules/**/*.ts` es 100 %.

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Cuántos módulos | **Dos: `ui-kit` (piezas, tema, estado de pantalla y marco) y `es-ar` (textos de montos, números y días)** | El servidor y las reglas usan `es-ar` sin cargar nada de pantalla; el marco se arma solo con piezas del kit y sus tokens | Un módulo depende de otro (`ui-kit → es-ar`): cambia la regla de ADR-0047 §1 |
| | Uno solo, `ui-kit`, con los textos en su `shared/` | Ninguna regla nueva entre módulos | El servidor importaría `@modules/ui-kit/shared/formatMoney`: un nombre que engaña; quien quiere solo los días copia todo el kit |
| | Tres: `ui-kit`, `app-shell` (el marco) y `es-ar` | Quien no quiere el marco no lo copia | No hay un segundo uso del kit sin marco (12.4); el marco usa los tokens, `Menu`, `Icon`, `Slot`, `useViewport`: dos módulos que siempre van juntos; sin el marco, nada de él se carga igual (no se importa) |
| Cómo llegan el menú, las pantallas y los permisos al marco | **`createFrame(setup)`, con datos y componentes del anfitrión** (como `createAllow`) | El marco no conoce permisos ni sesión: recibe `canOpen(entry)`; lo de Ferrebress queda en componentes que el anfitrión pasa | Un archivo más del anfitrión que lo arma |
| | El anfitrión pasa el menú ya filtrado | Más simple | Cambia lo que se ve: hoy las pestañas se filtran sobre la sección completa (`FrameTabs`), aunque la pantalla abierta no se pueda abrir |
| | Contexto de Preact | Nada que pasar a mano | Escondido; falla en ejecución si falta |
| Cobertura del kit | **La de hoy: 100 % de `store`, `storage`, `Toast/sendWithUndo.ts` y de lo que se mueve de `app/`; las piezas, por las capturas** | Nada nuevo que probar; las piezas ya tienen su prueba (330 capturas) | Una excepción a «todo módulo al 100 %» |
| | 100 % de todo `.ts` del kit | Igual que los otros módulos | Unas 40 pruebas nuevas de código que las capturas ya cubren; el paso crece a L |

## Decisión

### 1. Los dos módulos
```
src/modules/es-ar/shared/      plain TypeScript (valibot only): what the screens AND the server write
  formatMoney, formatThousands, isNegativeMoney        hoy src/shared/money/
  addDays, dateOf, dateText, dayMonth, dayMonthYear, daysBetween, isoDaySchema, isoOf, weekdayName   hoy src/shared/dates/
  countText, foldText, formatDecimal, formatPercent, hasWords, parseDecimal, parseMoney             hoy src/frontend/lib/format/
src/modules/ui-kit/client/     Preact, browser only: the screens import it, the server never
  ui/<Name>/                   the 79 folders of lib/ui as they are; ui/index.ts, the only re-export (public API)
  theme/                       tokens.css, base.css, dark.css, palettes/*.css, swatches.css, motion.css, text.module.css,
                               fonts.css, fonts/*.woff2 + OFL.txt, theme.ts, palettes.ts, fade.ts (the only View Transition)
  motion/isMotionReduced.ts
  storage/                     localValue, sessionValue, storedValue, memoryStorage, keepStorageApart
  store/                       createSelection, useStore, useLoaded, loadFailure, runHook
  frame/                       the app frame (ADR-0009): createFrame, DesktopFrame, PhoneFrame, Sidebar, SideItem,
                               MoreButton, BottomBar, FrameTabs, BackLink, CompactHead, useScreenEnter, useMoreOpen,
                               shownSections, sectionOf, firstScreenOf, findScreen, types
  THIRD-PARTY.md               Lucide 0.460 (ISC) and the fonts (OFL 1.1), with their notices
```
- **Un solo sentido entre módulos:** `ui-kit` importa `@modules/es-ar/shared/*`; `es-ar` no importa nada; ninguno
  importa `access` ni Ferrebress. El README del kit dice que se copian los dos.
- **Queda en Ferrebress:** `lib/http` (y su uso en las pantallas), `lib/events`, `lib/image`, `lib/privacy`, `lib/dev`,
  `lib/frame/isTopPage.ts`; de `app/`: `menu.ts` (los datos del menú), `screens.ts` y `routes/`, `AppFrame.tsx` (las capas
  de sesión, confirmación, teléfono vinculado y foto), `shownMenu.ts` (llama a `shownSections` con `canDo`),
  `menuCounts.ts`, `menuEntryOf.ts`, `menuScreens.ts`, `homeScreen.ts`, `lackingOf.ts`, `namedLacking.ts`,
  `grantAskOf.ts`, `session.ts`, `useGo.ts` (pasa a `frame.useGo`), `dev/` (la galería `/dev/ui`), `demo/`; de
  `app/frame/`: `HeaderButtons`, `FrameBanners`, `PublicDemo*`, `ScreenLacking`, `ScreenLoadFailed`, `SessionLayer`,
  `ConfirmLayer`, `Lazy*`, `ReportDialog`, `ReportShots`, `SidebarFoot`, `UserButton` y sus `.ts` (`frameAlerts`,
  `grantTexts`, `useGranters`, `useLacking`, `confirmWithGoogle`, `useFingerprintConfirm`, `createReportOpening`,
  `useReportShots`, `devStates`). El logo sigue en `domain/Brand/`.

### 2. El contrato con el anfitrión
**Piezas, tema y estado** (`client/ui`, `theme`, `store`, `storage`): no piden nada más que montar `ToastStack` y
`Tooltips` una vez e importar `theme/theme` al arrancar. Una sola cosa se inyecta:
```ts
// client/ui/Toast/toastSettings.ts, set once by the host at start (like httpSettings)
export const toastSettings: { isCancelled: (error: unknown) => boolean } = { isCancelled: () => false };
```
Ferrebress, en `app/main.tsx`: `toastSettings.isCancelled = (e) => e instanceof HttpError && e.kind === "cancelled"`.
`saveOrRetry` y `sendWithUndo` lo leen en lugar de importar `HttpError`. Los textos siguen viniendo por props, con los
mismos valores por defecto en castellano. Las claves del navegador no cambian (`ui-mode`, `ui-palette`, `ui-motion`,
`frame-collapsed`, `frame-more`, bajo el prefijo del build): nadie pierde su modo, paleta ni menú minimizado.

**Marco** (`client/frame/createFrame.ts`), genérico en `T`, lo que abre cada entrada:
```ts
type MenuTab<T> = { id: string; name: string; count?: number | undefined } & T
type MenuSection<T> = { id: string; name: string; short?: string; icon: IconName; key: string; count?: number | undefined; isMore?: boolean }
  & ({ tabs: MenuTab<T>[] } | ({ tabs?: never } & T))
interface FrameScreen { id: string; path: string; title: string; parent?: string; isFrameless?: boolean }
interface FrameSetup<T> {
  menu: MenuSection<T>[];                       // counts as getters, read while rendering
  screens: FrameScreen[];
  canOpen: (entry: T) => boolean;               // read while rendering: follows the permissions (RF-US-24)
  useNavigate: () => (path: string) => void;    // the host's router (Ferrebress: lib/router, preact-iso)
  brand: { name: string; mark: Shade; logo: Shade };       // Shade = { light: url; dark: url }
  Bands: ComponentType;                         // the bands over the header (FrameBanners)
  HeaderButtons: ComponentType<{ title: string }>;
  SidebarFoot: ComponentType;
  moreFoot: () => MenuItem[];                   // the phone's «Más» after its separator («Salir»)
  ScreenBody: ComponentType<{ screenId: string; children: ComponentChildren }>;  // ScreenLacking + ScreenLoadFailed
}
createFrame(setup) → { Frame, useGo, findScreen, sectionOf, shownSections }
```
- `Frame({ path, children })` elige `DesktopFrame` o `PhoneFrame` con `useViewport`, arma título (`screenTitle` o el de
  la ruta, o `brand.name`), pestaña y «volver» como hoy `AppFrame.frameOf`.
- `shownSections()` es la regla genérica de hoy `shownMenu` con `canOpen`; `FrameTabs` sigue filtrando las pestañas de
  la sección completa, como hoy.
- Ferrebress arma todo en un archivo, `app/frameSetup.ts`, con `T = { permissions: readonly PermissionId[] }` y
  `canOpen = (entry) => canDo(...entry.permissions)`: `menu.ts` no cambia sus datos.
- El marco no conoce permisos, sesión, demo ni reportes: llegan como componentes. Sus textos fijos («Menú», «Más»,
  «Agrandar el menú», «Minimizar el menú») quedan en castellano, como los de `lib/ui`.

### 3. Reglas que cambian (ESLint, alias, cobertura)
- **Regla general del `client/` de un módulo:** TypeScript con el DOM que importa solo a sí mismo y a su `shared/`, y
  puede usar **Preact 11 y `@preact/signals`**, la pila de pantallas del proyecto (`preact`, `preact/*`,
  `@preact/signals`). Nada más del frente: ni `preact-iso`, ni `@lib`, `@domain`, `@app`, `@features`. Vale para todo
  módulo (el editor BPMN de ADR-0051 también la usa); el de Anomalías (ADR-0052) simplemente no usa Preact. La primera
  tarjeta de construcción que crea un `client/` con Preact amplía esa línea de `src/CONVENTIONS.md` y la regla de ESLint.
- El kit además importa `@modules/es-ar/shared/*` (la única dependencia entre módulos, §1). Los `.css` de `client/` usan
  solo `var(--x)` de `theme/`. Como el `client/` del kit tiene subcarpetas, «nunca por encima de su carpeta» se mide por
  profundidad, como en `src/backend`.
- `frontend` importa `client/` y `shared/` de un módulo (ya está en `CONVENTIONS.md`); `backend` y `src/shared`, nunca
  `client/`.
- Se quita la excepción `lib → @shared/dates, @shared/money`; la de `localStorage`/`sessionStorage` pasa a
  `src/modules/ui-kit/client/storage/**`.
- Alias: ninguno nuevo (`@modules`). Requiere Vite (módulos CSS, `import.meta.env.BASE_URL`) y TypeScript estricto.
- Cobertura: `src/modules/**/*.ts` al 100 % salvo `src/modules/ui-kit/client/{ui,theme,motion,frame}/**`, de los
  que se listan los mismos que hoy (`Toast/sendWithUndo.ts`) más los `.ts` del marco que hoy están al 100 %
  (`shownSections`, `sectionOf`, `firstScreenOf`, `findScreen`). `store/` y `storage/` siguen al 100 %.

### 4. Dependencias y licencias
| Qué | Usa | Licencia |
|---|---|---|
| `es-ar` | `valibot` (solo `isoDaySchema`) | MIT |
| `ui-kit` | `preact` 11, `@preact/signals`, `es-ar` | MIT |
| Íconos | SVG de Lucide 0.460 copiados (ADR-0013), `client/ui/Icon/iconPaths.ts`, `morePaths.ts`; el de `Calendar/DateField.tsx` | ISC: conservar el aviso |
| Fuentes | Kanit y Manrope en `client/theme/fonts/` con su `OFL.txt` | SIL OFL 1.1: incluir la licencia, no venderlas solas |

`THIRD-PARTY.md` del kit copia los avisos que hoy están en `src/frontend/public/LICENSES.txt`; `TERCEROS.md` cambia las
rutas. Ninguna librería nueva.

### 5. Migración
| Hoy | Pasa a |
|---|---|
| `src/shared/money/*` (con `formatMoney.test.ts`) | `src/modules/es-ar/shared/` |
| `src/shared/dates/*` (con `addDays`, `dateText`, `daysBetween` `.test.ts`) | `src/modules/es-ar/shared/` |
| `src/frontend/lib/format/*` | `src/modules/es-ar/shared/` |
| `src/frontend/lib/theme/**` (fuentes y `OFL.txt` incluidos) | `src/modules/ui-kit/client/theme/` |
| `src/frontend/lib/motion/isMotionReduced.ts` | `src/modules/ui-kit/client/motion/` |
| `src/frontend/lib/storage/*` | `src/modules/ui-kit/client/storage/` |
| `src/frontend/lib/store/*` | `src/modules/ui-kit/client/store/` |
| `src/frontend/lib/router/useNavigate.ts`, `app/routePath.ts` | quedan en Ferrebress (usan `preact-iso`); el marco recibe `useNavigate` en su `setup` |
| `src/frontend/lib/ui/**` (79 carpetas e `index.ts`) | `src/modules/ui-kit/client/ui/` (+ `Toast/toastSettings.ts`) |
| `app/frame/{DesktopFrame,PhoneFrame,Sidebar,SideItem,MoreButton,BottomBar,FrameTabs,BackLink,CompactHead}.tsx` y sus `.module.css`, `useScreenEnter.ts`, `useMoreOpen.ts`, `frameProps.ts` | `src/modules/ui-kit/client/frame/` (sin `Brand` fijo ni «Salir»: llegan del `setup`) |
| `app/{sectionOf,firstScreenOf,findScreen}.ts`, la regla de `app/shownMenu.ts`, los tipos de `app/menu.ts` | `src/modules/ui-kit/client/frame/` (`shownSections`, `types.ts`) |
| `app/AppFrame.tsx`, `app/menu.ts` (datos), `app/shownMenu.ts`, `app/useGo.ts` | quedan en Ferrebress, armados con `app/frameSetup.ts` (nuevo) |
| `lib/http`, `lib/events`, `lib/image`, `lib/privacy`, `lib/dev`, `lib/frame` y el resto de `app/frame/` | quedan en Ferrebress |

### 6. Pasos (cada uno, una tarjeta futura)
Cada paso mueve archivos con `git mv` y cambia los imports con un reemplazo mecánico; no cambia una línea de lógica
salvo lo dicho. Van en serie: cada uno toca cientos de imports y choca con cualquier otro PR abierto, así que conviene
hacerlos con pocos PR abiertos.

| # | Paso | Tamaño | Qué prueba que nada cambió |
|---|---|---|---|
| 1 | Reglas: el `client/` con Preact 11 y `@preact/signals` en `CONVENTIONS.md` y ESLint, el sentido `ui-kit → es-ar`, cobertura, `CONVENTIONS.md`; sin mover código | S | No cambia `src/` fuera de configuración: capturas, e2e y `pnpm size` iguales |
| 2 | `es-ar`: mover `money`, `dates`, `lib/format`; ~245 archivos (servidor, `shared`, pantallas); pruebas para lo de `lib/format` que quede sin cubrir al 100 % | M | Pruebas del servidor y de `shared` intactas; las 330 capturas sin cambios |
| 3 | `ui-kit` base: `theme` (CSS, fuentes, paletas, `fade`), `motion`, `storage`, `store`; ~250 archivos | M | Las 330 capturas (claro y oscuro, cuatro paletas en Configuración): el orden del CSS no cambia; e2e de preferencias (`preferences.spec.ts`) y de la demo |
| 4 | `ui-kit/client/ui`: las 79 carpetas, `toastSettings` en lugar de `HttpError`; ~540 archivos | L | Las 330 capturas; `sendWithUndo.test.ts` con un error inventado; e2e de «Deshacer» y «Reintentar» |
| 5 | `ui-kit/client/frame`: `createFrame`, `frameSetup.ts`, `AppFrame` lo usa; pruebas de `shownSections` con un menú inventado | M | Capturas de cada pantalla en computadora y celular (menú, «Más», pestañas, volver); `shownMenu.test.ts` y `homeScreen.test.ts` siguen iguales; e2e `permissions.spec.ts`, `everyScreen.spec.ts` |
| 6 | Cierre: README de los dos módulos «extraído», `THIRD-PARTY.md`, `TERCEROS.md`, rutas en ADR-0007, 0008, 0012, 0013 y `CONVENTIONS.md` | S | Solo documentos y rutas |

**Qué prueba en cada paso que la pantalla no cambió:**
- El workflow «Frontend · pruebas visuales» corre las 330 capturas (y la demo pública) en cada PR: tiene que pasar
  **sin actualizar ninguna**. El PR no puede tocar `tests/visual/__screenshots__/`; si una falla, se corrige el paso,
  nunca la captura.
- `pnpm size` se anota en el PR antes y después: mover archivos no cambia lo que se carga, así que la primera carga
  queda en 73,2 KB (± 0,2 KB por nombres de clases y de archivos) y lejos de 100 KB. Si sube más, algo entró a la
  primera carga que antes iba aparte, y el paso se corrige.
- Los recorridos completos (`tests/e2e`) y `pnpm check` en verde.

### 7. Riesgos y lo que cambia en pantalla
- **En pantalla no cambia nada:** ni un color, una medida, un texto, un movimiento ni el orden de los elementos, en
  computadora ni en celular, claro ni oscuro, en ninguna paleta. Tampoco cambia lo que se guarda en el navegador.
- **Orden del CSS:** si al mover un archivo cambia el orden en que se importan los estilos, una regla puede ganarle a
  otra. Se mantiene el orden de `theme/theme.ts` y del grafo de imports; las capturas lo detectan.
- **Fuentes y `url()`:** `fonts.css` usa rutas relativas y se mueve con `fonts/`; la carpeta queda fuera de la raíz de
  Vite (`src/frontend`), como hoy `access`: el build y `pnpm dev` ya sirven `@modules`.
- **Lo que no tiene captura:** la galería `/dev/ui` (solo desarrollo) y estados que solo se alcanzan con `?estado=`;
  la galería se abre a mano en el paso 4 para ver que carga.
- **Conflictos:** los pasos 2 a 4 reescriben cientos de imports; una rama abierta que agregue un import viejo falla en
  ESLint (la regla nueva lo marca) y se corrige al actualizarla.
- **Otro módulo que tome una pieza:** si el análisis de los pedidos al servidor (`lib/http`) cambia `HttpError`,
  `toastSettings.isCancelled` es el único punto que lo toca.

### 8. Pruebas
| Hoy | Pasa a | Cita |
|---|---|---|
| `src/shared/money/formatMoney.test.ts`, `src/shared/dates/{addDays,dateText,daysBetween}.test.ts` | `es-ar/shared/` | RF-VE-05, RF-VE-12, CU-12, RF-CO-04, RF-CO-06 |
| `lib/store/{createSelection,useLoaded,useStore}.test.ts` | `ui-kit/client/store/` | CU-03, CU-17, RF-GE-01 |
| `lib/storage/{storedValue,memoryStorage}.test.ts` | `ui-kit/client/storage/` | RF-US-14 |
| `lib/ui/Toast/sendWithUndo.test.ts` | `ui-kit/client/ui/Toast/`, con un error inventado en lugar de `httpFailure` | RF-GE-05, RF-US-29, RNF-08 |
| — | `ui-kit/client/frame/shownSections.test.ts`, menú inventado | RF-US-22, RF-US-24 |
| `app/{menu,shownMenu,homeScreen}.test.ts` | quedan en Ferrebress (prueban su menú y sus permisos) | RF-US-15, RF-US-22, RF-US-23, RF-US-24, CU-03, CU-12 |
| `lib/events/listenServerEvent.test.ts`, `lib/http/*`, `lib/image/*` | quedan | — |

Los módulos citan los ids de Ferrebress, como `access`: es de dónde salió cada caso. La cobertura sigue al 100 % de lo
que hoy se exige (§3).

## Justificación
- **Reutilización (12.8):** otro proyecto copia dos carpetas y tiene el estilo aprobado entero: tokens, tema claro y
  oscuro, cuatro paletas, movimiento, 79 piezas y el marco de computadora y celular.
- **KISS y 12.4:** el marco no se separa sin un segundo uso del kit sin marco; el contrato es un solo `setup`, como
  `createAllow`; lo único inyectado en las piezas es `isCancelled`.
- **Nada se ve distinto (2.1.2, RNF-02):** los archivos se mueven tal cual; las capturas, que ya cubren todas las
  pantallas, lo prueban en cada paso.
- **Rendimiento (ADR-0006):** no se agrega código a la primera carga; `createFrame` reemplaza lo que hoy arma
  `AppFrame`.
- **Una regla, un lugar (12.5):** los textos de montos y días los escriben el servidor y las pantallas desde `es-ar`.

## Lo que se pierde
- Un módulo depende de otro (`ui-kit → es-ar`), contra ADR-0047 §1 tal como está escrito.
- El `client/` de un módulo puede usar Preact: un proyecto con otro framework no copia el kit tal cual.
- El kit no está al 100 % de cobertura unitaria como los otros módulos: sus piezas las prueban las capturas de
  Ferrebress, que no viajan con él.
- Tres PR grandes de imports (pasos 2 a 4) que chocan con cualquier rama abierta.
- Las rutas `@lib/ui/index`, `@lib/theme/...` que citan ADR, comentarios y la skill de maquetas cambian.
- El kit queda atado a Preact y a Vite.

## Se revisa si
- Otro proyecto quiere el kit sin el marco, o el marco con otras piezas: se separa `frame/` en su módulo.
- Otro idioma o país: `es-ar` se reemplaza por su par, con los mismos nombres.

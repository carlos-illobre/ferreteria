# ADR-0055 — Kit de pantallas: módulos reutilizables `src/modules/ui-kit/` (piezas, tema, marco) y `src/modules/es-ar/` (textos y días)

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-20
- **Requerimientos relacionados:** Constitución 2.1.2, 12.4, 12.8; RNF-02; RF-GE-01 a RF-GE-05, RF-US-14, RF-US-22,
  RF-US-24, RNF-08; ADR-0006, ADR-0007, ADR-0008, ADR-0009, ADR-0011, ADR-0012, ADR-0013, ADR-0014, ADR-0016,
  ADR-0046, ADR-0047, ADR-0052

## Contexto
- La Constitución (12.8) pide que lo reutilizable en otros proyectos quede separado de lo propio del producto. El
  modelo es `src/modules/access/` (ADR-0047): una carpeta que otro proyecto copia leyendo solo su README, que no importa
  nada de Ferrebress y que recibe lo que necesita por funciones y tipos.
- Las piezas de pantalla, el tema y el estado de pantalla no conocen el negocio: importan solo Preact, `@preact/signals`
  y los textos de montos, números y días. El marco (menú lateral en la computadora, barra de abajo en el celular,
  ADR-0009) sí lo necesita: qué puede abrir cada persona, la sesión, la demo pública, los reportes, el teléfono vinculado.
- Los textos de montos y días los escriben también el servidor y las reglas de `src/shared`.
- El canal con el servidor (`lib/events`, ADR-0030) y los pedidos (`lib/http`) no son piezas de pantalla.
- Las capturas aprobadas (`tests/visual/__screenshots__/`) corren en cada PR; la primera carga tiene un límite de 100 KB
  gzip (ADR-0006, `pnpm size`).

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Cuántos módulos | **Dos: `ui-kit` (piezas, tema, estado de pantalla y marco) y `es-ar` (textos de montos, números y días)** | El servidor y las reglas usan `es-ar` sin cargar nada de pantalla; el marco se arma solo con piezas del kit y sus tokens | `ui-kit` depende de `es-ar`: hace falta la regla del módulo hoja (§1) |
| | Uno solo, `ui-kit`, con los textos en su `shared/` | Ninguna regla nueva entre módulos | El servidor importaría `@modules/ui-kit/shared/formatMoney`: un nombre que engaña; quien quiere solo los días copia todo el kit |
| | Tres: `ui-kit`, `app-shell` (el marco) y `es-ar` | Quien no quiere el marco no lo copia | No hay un segundo uso del kit sin marco (12.4); el marco usa los tokens, `Menu`, `Icon`, `Slot`, `useViewport`: dos módulos que siempre van juntos; sin el marco, nada de él se carga igual (no se importa) |
| Cómo llegan el menú, las pantallas y los permisos al marco | **`createFrame(setup)`, con datos y componentes del anfitrión** (como `createAllow`) | El marco no conoce permisos ni sesión: recibe `canOpen(entry)`; lo de Ferrebress queda en componentes que el anfitrión pasa | Un archivo más del anfitrión que lo arma |
| | El anfitrión pasa el menú ya filtrado | Más simple | Las pestañas se filtran sobre la sección completa (`FrameTabs`), aunque la pantalla abierta no se pueda abrir: el marco necesita el menú entero |
| | Contexto de Preact | Nada que pasar a mano | Escondido; falla en ejecución si falta |
| Cobertura del kit | **100 % de todo `.ts` de los dos módulos, ganchos incluidos; los `.tsx`, por las capturas y los recorridos (ADR-0046)** | La regla de siempre: cobertura 100 %, lo que no se prueba se borra, nunca se excluye; el módulo viaja con sus pruebas | Probar los ganchos y el tablero en Node, sin página |
| | Solo `store`, `storage` y `sendWithUndo`, y las piezas por las capturas | Menos pruebas | Excluye código de un módulo: contra la regla de cobertura |

## Decisión

### 1. Los dos módulos
```
src/modules/es-ar/shared/      plain TypeScript (valibot only): what the screens AND the server write
  formatMoney, formatThousands, isNegativeMoney
  addDays, dateOf, dateText, dayMonth, dayMonthYear, daysBetween, isoDaySchema, isoOf, weekdayName
  countText, foldText, formatDecimal, formatPercent, hasWords, parseDecimal, parseMoney, withoutDirectionMarks
src/modules/ui-kit/client/     Preact, browser only: the screens import it, the server never
  ui/<Name>/                   one folder per piece; ui/index.ts, the only re-export (public API)
  theme/                       tokens.css, base.css, dark.css, palettes/*.css, swatches.css, motion.css, text.module.css,
                               fonts.css, fonts/*.woff2 + OFL.txt, theme.ts, palettes.ts, fade.ts (the only View Transition)
  motion/isMotionReduced.ts
  storage/                     localValue, sessionValue, storedValue, memoryStorage, keepStorageApart
  store/                       createSelection, useStore, useLoaded, loadFailure, runHook
  frame/                       the app frame (ADR-0009): createFrame, framePartsOf, frameViewOf, DesktopFrame,
                               PhoneFrame, FrameBands, Sidebar, SideItem, MoreButton, BottomBar, FrameTabs, BackLink,
                               CompactHead, useScreenEnter, useMoreOpen, usePublishedHeight, shownSections, sectionOf,
                               firstScreenOf, findFrameScreen, goToScreen, frameProps, types
src/modules/ui-kit/THIRD-PARTY.md   Lucide 0.460 (ISC) and the fonts (OFL 1.1), with their notices
```
- **Regla del módulo hoja (vale para todo módulo):** un módulo puede depender de un **módulo hoja**, uno sin
  dependencias propias de otros módulos, y lo declara en su README («Depends on»). `es-ar` es hoja: sin otros módulos y
  sin pantallas. `ui-kit` importa `@modules/es-ar/shared/*` y lo declara; ninguno importa `access` ni Ferrebress.
  Un módulo hoja que pasa a depender de otro deja de serlo, y quien dependía de él se revisa. ESLint permite a un
  módulo importar solo los `shared/` de los módulos hoja que declara.
- **Queda en Ferrebress:** `lib/http` (y su uso en las pantallas), `lib/events`, `lib/image`, `lib/privacy`, `lib/dev`,
  `lib/frame/isTopPage.ts`; de `app/`: `menu.ts` (los datos del menú), `screens.ts` y `routes/`, `AppFrame.tsx` (las capas
  de sesión, confirmación, teléfono vinculado y foto), `shownMenu.ts` (llama a `shownSections` con `canOpen`),
  `menuCounts.ts`, `menuEntryOf.ts`, `menuScreens.ts`, `homeScreen.ts`, `lackingOf.ts`, `namedLacking.ts`,
  `grantAskOf.ts`, `session.ts`, `findScreen.ts` y `useGo.ts` (llaman a `findFrameScreen` y `goToScreen` con sus
  pantallas), `canOpen.ts`, `dev/` (la galería `/dev/ui`), `demo/`; de
  `app/frame/`: `HeaderButtons`, `FrameBanners`, `EnvironmentBanner`, `PublicDemoBanner`, `BandStage` (lo que va sin
  marco), `ScreenBody`, `useMoreFoot`, `ScreenLacking`, `ScreenLoadFailed`, `SessionLayer`,
  `ConfirmLayer`, `Lazy*`, `ReportDialog`, `ReportShots`, `SidebarFoot`, `UserButton` y sus `.ts` (`frameAlerts`,
  `grantTexts`, `useGranters`, `useLacking`, `useConfirmCode`, `useFingerprintConfirm`, `createReportOpening`,
  `useReportShots`, `devStates`). El logo sigue en `domain/Brand/`.

### 2. El contrato con el anfitrión
**Piezas, tema y estado** (`client/ui`, `theme`, `store`, `storage`): no piden nada más que montar `ToastStack` y
`Tooltips` una vez e importar `theme/theme` al arrancar. Dos cosas se inyectan, las
dos en los avisos:
```ts
// client/ui/Toast/toastSettings.ts, set once by the host at start (like httpSettings)
export const toastSettings: { isCancelled: (error: unknown) => boolean; placeOf: () => string } = {
  isCancelled: () => false,                     // a save the person chose not to confirm: no notice (RF-US-29)
  placeOf: () => "",                            // where the person is: what waits there goes with it (dropGone)
};
```
Ferrebress las fija en `app/main.tsx`, con `isCancelledRequest` (`lib/http`) y `screenPlace`. Los textos vienen por
props, con valores por defecto en castellano. Las claves del navegador son `ui-mode`, `ui-palette`, `ui-motion`,
`frame-collapsed` y `frame-more`, bajo el prefijo del build: cambiarlas hace perder el modo, la paleta o el menú
minimizado.

**Marco** (`client/frame/createFrame.tsx`), genérico en `T`, lo que abre cada entrada:
```ts
type Opens<T, Tab> = ({ tabs: Tab[] } & { [K in keyof T]?: never }) | ({ tabs?: never } & T)
type MenuLeaf<T> = { id: string; name: string; count?: number | undefined } & T
type MenuTab<T> = { id: string; name: string; count?: number | undefined } & Opens<T, MenuLeaf<T>>  // its own tabs: a second row
type MenuSection<T> = { id: string; name: string; short?: string; icon: IconName; key: string; count?: number | undefined; isMore?: boolean }
  & Opens<T, MenuTab<T>>
interface FrameScreen { id: string; path: string; title: string; parent?: string; isFrameless?: boolean }
interface FrameSetup<T> {
  menu: MenuSection<T>[];                       // counts as getters, read while rendering
  screens: FrameScreen[];
  canOpen: (entry: T) => boolean;               // read while rendering: follows the permissions (RF-US-24)
  useNavigate: () => (path: string) => void;    // the host's router (Ferrebress: lib/router, preact-iso)
  brand: { name: string; mark: Shade; logo: Shade };       // Shade = { light: url; dark: url }
  Bands: ComponentType;                         // the bands over the header (FrameBanners); the frame measures them
  HeaderButtons: ComponentType<{ title: string }>;
  SidebarFoot: ComponentType<{ isCollapsed: boolean }>;
  useMoreFoot: () => MenuItem[];                // a hook: the phone's «Más» after its separator («Salir»)
  ScreenBody: ComponentType<{ screenId: string; children: ComponentChildren }>;  // ScreenLacking + ScreenLoadFailed
}
createFrame(setup) → Frame                      // a component: <Frame path={path}>{screen}</Frame>
```
- `Frame({ path, children })` elige `DesktopFrame` o `PhoneFrame` con `useViewport`, arma título (`screenTitle` o el de
  la ruta, o `brand.name`), pestaña y «volver» (`frameViewOf`).
- `shownSections(menu, canOpen)`, `findFrameScreen(screens, path)` y `goToScreen(screens, navigate)` son funciones
  aparte: el anfitrión las llama sin cargar el marco (su sesión busca la pantalla de la dirección y sus pruebas del menú
  corren sin página). `FrameTabs` filtra las pestañas de la sección completa, aunque la pantalla abierta no se pueda
  abrir.
- Ferrebress arma todo en un archivo, `app/frameSetup.ts`, con `T = { permissions: readonly PermissionId[] }` y
  `canOpen = (entry) => canDo(...entry.permissions)` (`app/canOpen.ts`).
- El marco mide las franjas del anfitrión y publica su alto (`--frame-bands`, 0 en `tokens.css`): las piezas que tapan la
  pantalla (`Page`, `Drawer`, `Gate`) empiezan debajo.
- El marco no conoce permisos, sesión, demo ni reportes: llegan como componentes. Sus textos fijos («Menú», «Más»,
  «Agrandar el menú», «Minimizar el menú») están en castellano, como los de las piezas.

### 3. Reglas (ESLint, alias, cobertura)
- **Regla general del `client/` de un módulo:** TypeScript con el DOM que importa solo a sí mismo y a su `shared/`, y
  puede usar **Preact 11 y `@preact/signals`**, la pila de pantallas del proyecto (`preact`, `preact/*`,
  `@preact/signals`). Nada más del frente: ni `preact-iso`, ni `@lib`, `@domain`, `@app`, `@features`. Vale para todo
  módulo (el editor BPMN de ADR-0051 también la usa); el de Anomalías (ADR-0052) simplemente no usa Preact.
- El kit además importa `@modules/es-ar/shared/*`, su módulo hoja (§1). Los `.css` de `client/` usan
  solo `var(--x)` de `theme/`. Como el `client/` del kit tiene subcarpetas, «nunca por encima de su carpeta» se mide por
  profundidad, como en `src/backend`.
- `frontend` importa `client/` y `shared/` de un módulo (`src/CONVENTIONS.md`); `backend` y `src/shared`, nunca
  `client/`.
- `localStorage` y `sessionStorage`, solo en `src/modules/ui-kit/client/storage/**`.
- Alias: ninguno nuevo (`@modules`). Requiere Vite (módulos CSS, `import.meta.env.BASE_URL`) y TypeScript estricto.
- Cobertura: `src/modules/**/*.ts` al 100 %, sin excepciones: todo `.ts` de los dos módulos, ganchos incluidos. Los
  `.tsx` quedan fuera, como los de `src/frontend` (ADR-0046): los cubren las capturas y los recorridos.
- **Cómo se prueban los ganchos sin página:** en Node, con `runHook` y los globales del navegador falsos
  (`vi.stubGlobal` de `document`, `matchMedia`, `requestAnimationFrame`, `Element.animate`). Si algún gancho no se deja probar así, un entorno DOM de prueba (por ejemplo
  `happy-dom`) es una librería nueva y va en un PR propio con su licencia (Constitución 8.6).

### 4. Dependencias y licencias
| Qué | Usa | Licencia |
|---|---|---|
| `es-ar` | `valibot` (solo `isoDaySchema`) | MIT |
| `ui-kit` | `preact` 11, `@preact/signals`, `es-ar` | MIT |
| Íconos | SVG de Lucide 0.460 copiados (ADR-0013), `client/ui/Icon/iconPaths.ts`, `morePaths.ts` y `auditPaths.ts`; los de `Calendar/DateField.tsx` y `PalettePicker/PalettePicker.tsx` | ISC: conservar el aviso |
| Fuentes | Kanit y Manrope en `client/theme/fonts/` con su `OFL.txt` | SIL OFL 1.1: incluir la licencia, no venderlas solas |

`THIRD-PARTY.md` del kit trae los avisos de los íconos y las fuentes, con el mismo texto que
`src/frontend/public/LICENSES.txt`, que va con la aplicación (`tools/vite/licenseNotices.test.ts` los compara). Los de las
librerías los pone quien las instala; en Ferrebress, el build frena si falta uno (`tools/vite/licenseNotices.ts`).

### 5. Al cambiar el kit
- **Lo que se ve lo cuidan las capturas** de cada pantalla (claro, oscuro, computadora, celular) y los recorridos. Sin
  captura: la galería `/dev/ui` (solo desarrollo), el menú minimizado y los estados que solo se alcanzan con `?estado=`;
  se abren a mano.
- **Orden del CSS:** lo dan `theme/theme.ts` y el grafo de imports; con otro orden, una regla puede ganarle a otra.
- **Fuentes:** `fonts.css` usa rutas relativas a `fonts/`.
- **Primera carga:** el marco y la pantalla de entrada van en ella (`pnpm size`); lo que se suma al kit y no es de la
  entrada va aparte.

### 6. Pruebas
| Dónde | Cita |
|---|---|
| `es-ar/shared/` | RF-VE-05, RF-VE-12, CU-12, RF-CO-04, RF-CO-06 (montos y días); el CU de la pantalla que usa cada función: CU-06 (`foldText`, `hasWords`), CU-11 (`formatDecimal`, `parseDecimal`, `formatPercent`), CU-12 (`formatPercent`), CU-10 (`countText`, `parseMoney`) |
| `ui-kit/client/store/` | CU-03, CU-17, RF-GE-01 |
| `ui-kit/client/storage/` | RF-US-14 |
| `ui-kit/client/theme/`, `motion/` | ADR-0007, ADR-0014, RF-US-14 |
| `ui-kit/client/ui/` | las de cada pieza: RF-GE-02, RF-GE-05, RF-US-29, RNF-08 (avisos), CU-10, CU-12 (calendario), CU-03, CU-17 (tablero, «Lista \| Tablero»), RF-VE-01, RF-GE-06 (cámara) |
| `ui-kit/client/frame/`, con un menú inventado (`frameFixtures.ts`) | RF-US-22, RF-US-24, CU-06, ADR-0009 |
| `app/{menu,shownMenu,homeScreen}.test.ts`, en Ferrebress: su menú y sus permisos | RF-US-15, RF-US-22, RF-US-23, RF-US-24, CU-03, CU-12 |

Los módulos citan los ids de Ferrebress, como `access`: es de dónde salió cada caso.

## Justificación
- **Reutilización (12.8):** otro proyecto copia dos carpetas y tiene el estilo aprobado entero: tokens, tema claro y
  oscuro, cuatro paletas, movimiento, las piezas y el marco de computadora y celular.
- **KISS y 12.4:** el marco no se separa sin un segundo uso del kit sin marco; el contrato es un solo `setup`, como
  `createAllow`; lo único inyectado en las piezas es `toastSettings`.
- **Rendimiento (ADR-0006):** el módulo no agrega código a la primera carga: solo se carga lo que se importa.
- **Una regla, un lugar (12.5):** los textos de montos y días los escriben el servidor y las pantallas desde `es-ar`.

## Lo que se pierde
- Una regla más entre módulos (el módulo hoja): ESLint lee lo que declara cada README.
- El `client/` de un módulo puede usar Preact: un proyecto con otro framework no copia el kit tal cual.
- Las piezas se prueban dos veces: sus `.ts` en Node y su aspecto con las capturas.
- El kit queda atado a Preact y a Vite.

## Se revisa si
- Otro proyecto quiere el kit sin el marco, o el marco con otras piezas: se separa `frame/` en su módulo.
- Otro idioma o país: `es-ar` se reemplaza por su par, con los mismos nombres.

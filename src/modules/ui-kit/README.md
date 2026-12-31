# UI kit module: pieces, theme and app frame

For the AI agent of **another project** that wants Ferrebress's look: minimal, rounded and friendly, on the computer
and the phone, light and dark, four palettes. **Extracted:** all of it lives in this folder. The design is
in [ADR-0055](../../../docs/adr/0055-kit-de-pantallas.md).

Copy `src/modules/ui-kit/` **and** `src/modules/es-ar/` (the texts of amounts, numbers and days it writes). The kit
knows nothing of the application it lives in.

**Depends on:** `es-ar`, a leaf module (it depends on no other module). A module may depend only on leaf modules, and
says which here.

## What it does

- **Tokens and theme.** Every color, size, radius, shadow and duration is a CSS variable (`theme/tokens.css`); dark
  mode (`dark.css`) and the palettes (`palettes/*.css`: Lavanda is the base, Arcilla, Acero, Bosque override colors
  only) change only variables. `theme` keeps mode, palette and motion as signals on `<html>` (`data-theme`,
  `data-palette`, `data-motion`), remembered on the device. The mode follows the device until the person picks one.
- **One View Transition:** the fade when the mode or the palette changes (`theme/fade.ts`), queued so two changes never
  cut each other. Everything else moves with CSS keyframes, transitions or WAAPI, and stops with the motion setting or
  the system's reduced motion (`motion/isMotionReduced`).
- **The pieces** (`ui/<Name>/`): buttons, fields, money and date inputs, calendar, tables, lists, cards, stats, meters,
  charts, a kanban board, dialogs that become bottom sheets on the phone, pages pushed from the side, menus, popovers,
  tooltips, toasts with «Deshacer» and «Reintentar», a camera viewfinder, skeletons, empty states, and the hooks they
  share (`useViewport`, `useLayer`, `useExit`, `useFlash`, `useRowAdded`, `useAutoFocus`…). Props in, events out; no
  data fetching, no business rules. Texts come by props, with Spanish defaults.
- **Forms that say what they lack:** `FormDialog` takes `problems` (each with its box's id) and its main button is never off: tapped too soon it
  says them and goes to the first box. Any other `Button` that can do nothing now takes `offWhy`, the reason, shown by `Tooltips` under the pointer
  and when it is tapped. `AnswerRow` is a question that one tap answers: a yes or no, or a few options.
- **A document in full screen:** `FullScreen` takes the pictures of its pages: the browser's full screen or the whole window, arrows, a pinch,
  and Esc, «Cerrar» or the phone's back to leave it. `useDoubleTap` opens it.
- **Drawing on a picture:** `MarkPicture` (`ui/MarkPicture/MarkPicture`, not in `index.ts`: load it with `import()` when it opens) shows a picture
  over the window, as a printed photo on a table with its `caption`, to mark it freehand, with arrows and texts, and gives it back as WebP, at its own size, with the marks in it. The host keeps
  the drawing (a signal that starts as `drawings.empty`), so it goes on later, and asks before marks are lost (`onClose(hasChanges)`). No library:
  a canvas in the picture's own dots. The color is `--pen`, the same in every theme.
- **Usable with the keyboard:** what opens something is a button or answers like one (`asButton`); a row that opens has
  its name as a button (`RowName`). The pieces carry the attributes a keyboard module can read (`data-mark`,
  `data-mark-main`, `data-letters`, `data-key`, `data-tabs`, `data-cancel`, `data-more`; `data-field`, the frame of a box;
  `data-latest`, the last row added). `Button`, `CircleButton`, `SearchField`, `Stepper`, `MiniStat` and `Disclosure` pass any
  `data-*`, such as `data-shortcut`; pieces with several buttons take its value by a prop (`shortcut`, `viewShortcut`,
  `undoShortcut`, and `tabShortcut` in the frame). The kit needs no
  such module: alone, they do nothing.
- **Screen state** (`store/`): `useLoaded` (what a screen loads, its failure kept in `loadFailure` for the frame),
  `createSelection`, `useStore`, `runHook` for tests.
- **Browser storage** (`storage/`): `localValue`, `sessionValue`, every key under the build's folder, so sites sharing
  an origin never read each other's; `keepStorageApart` for a page inside another page.
- **The app frame** (`frame/`): on the computer a side menu (collapsible, secondary sections inside «Más», counts as
  badges), a header with the title, the way back and the screen's buttons, and the section's tabs as a sliding
  segmented switch; on the phone the same header, the tabs, the screen's action bar and a bottom bar whose «Más» opens
  a sheet. Only the entries the host says the person may open are shown.

## Files and functions

```
client/   Preact and the browser; only the host's screens import it, never its server
  ui/index.ts        the only re-export: import pieces from here
  ui/<Name>/         one folder per piece: <Name>.tsx, <Name>.module.css and its own hooks
  ui/Toast/toastSettings.ts   toastSettings.isCancelled(error): a failed save the person cancelled (no notice);
                     toastSettings.placeOf(): where the person is, so what waits there can go (dropGone)
  ui/Toast/dropGone.ts   dropGone(isGone): what waits or failed on a place they can no longer open
  theme/theme.ts     theme { mode, chosenMode, palette, isMotionOn, toggleMode, setPalette, setMotion, apply }
  theme/palettes.ts  palettes: { id, name }[]
  theme/fade.ts      fade(update): the only View Transition
  theme/text.module.css   the text styles a screen composes
  theme/fonts/       Kanit and Manrope (woff2) with OFL.txt
  motion/isMotionReduced.ts
  storage/           localValue, sessionValue, storedValue, memoryStorage, keepStorageApart
  store/             useLoaded, loadFailure, createSelection, useStore, runHook
  ui/MoreBelow       right after a box that scrolls: a fade and an arrow while it has more below (CardBody, Card,
                     Table, Overlay, Page, Drawer, Board and the frame already have it); its
                     arrow never goes over what can be pressed, except a row of a list (data-row)
  frame/createFrame.tsx   createFrame(setup) → Frame, a component: <Frame path={path}>{screen}</Frame>
  frame/types.ts     MenuSection<T>, MenuTab<T>, MenuLeaf<T>, FrameScreen, FrameSetup<T>
  frame/             also for the host, without loading the frame: shownSections(menu, canOpen),
                     findFrameScreen(screens, path), goToScreen(screens, navigate)
THIRD-PARTY.md       Lucide 0.460 icons (ISC) and the fonts (SIL OFL 1.1), with their notices
```

## Plugging it in, step by step

1. **Build:** Vite with `@preact/preset-vite` (CSS modules, `import.meta.env.BASE_URL`), TypeScript strict, the alias
   `@modules` → `src/modules`. Dependencies: `preact` 11 and `@preact/signals`; `valibot` for `es-ar`. Any router: the frame gets
   `useNavigate` from the host.
2. **Lint rule:** `client/` imports only itself, `preact`, `preact/*`, `@preact/signals` and
   `@modules/es-ar/shared/*`; the host's server never imports `client/`; `localStorage` and `sessionStorage` only
   inside `client/storage/`.
3. **Start:** the host's entry imports `client/theme/theme` (it loads every CSS file in its order) and sets
   `toastSettings.isCancelled` if its HTTP client has a «cancelled» failure, and `toastSettings.placeOf` if a permission
   can be taken away with the screen open (then it calls `dropGone`). To apply a choice made on another device,
   `theme.apply({ mode, palette, isMotionOn })`.
4. **Mount once:** `ToastStack` and `Tooltips`, next to the router.
5. **Frame:** one file of the host builds the setup and calls `createFrame`:
   ```ts
   const Frame = createFrame<{ permissions: readonly string[] }>({
     menu,                 // MenuSection<T>[]: id, name, short?, icon, key, count? (a getter), isMore?, tabs? | T
     screens,              // { id, path, title, parent?, isFrameless? }[]
     canOpen: (entry) => entry.permissions.every((id) => mine.has(id)),   // read while rendering
     useNavigate,          // () => (path) => void, from the host's router
     brand: { name: "Mi app", mark: { light, dark }, logo: { light, dark } },
     Bands, HeaderButtons, SidebarFoot,   // the host's components (bands, header buttons, the menu's foot, told isCollapsed)
     useMoreFoot: () => [{   // a hook, called while rendering
       icon: "log-out", label: "Salir", isDanger: true, onClick: signOut }],
     ScreenBody,           // wraps each screen: «no permission», «could not load»
   });
   ```
   Every route renders inside `<Frame path={path}>`; a screen with `isFrameless` goes without it. Screens fill
   the header with `<Fill name="head-actions">` and `<Fill name="head-more">`, and the phone's action bar with
   `ActionBar`. `goToScreen(screens, useNavigate())(screenId)` navigates by id. The frame
   publishes the height of `Bands` as `--frame-bands`: the pieces that cover the screen (`Page`, `Drawer`, `Gate`) start
   under them.
6. **Licenses:** keep `THIRD-PARTY.md` and `client/theme/fonts/OFL.txt`, and serve their notices with the app.
7. **Look:** the host's own CSS uses only `var(--x)` from `theme/tokens.css`; the breakpoint is 900 px (`useViewport`).

## Tests

Every `.ts` file of the module, hooks included, is at 100 % coverage with its own tests, in Node without the host:
hooks run with `store/runHook` and the browser's globals faked (`vi.stubGlobal`); the frame's rules with an invented
menu. The `.tsx` pieces have no unit tests: the host keeps their look with screenshot tests of its screens
(Playwright, light and dark, computer and phone) and its end-to-end tests. The host must have:

- a screenshot per screen and state, so moving or updating the kit shows any change;
- a test of its menu with its permissions (what each person sees);
- its first-load size check, with the frame and the entry screen.

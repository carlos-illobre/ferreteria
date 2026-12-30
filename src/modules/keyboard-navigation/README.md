# Keyboard navigation module: the arrows move a mark, the text cursor stays

For the AI agent of **another project** that wants its web application used with the keyboard on a computer. Read only
this folder and copy it as it is: the module knows nothing of the application it lives in (Ferrebress, ADR-0058), needs
no framework and has no dependencies.

Two things are never confused: the **text cursor** (the browser's focus: Tab moves it from box to box) and the
**mark** (the arrows move it to anything that can be pressed or written in). So a person writes in a search
box and walks its results at the same time, and goes over a form without the cursor in every box.

## What it does

- **Arrows.** They go to every control of the page by what is seen: ← and → along its line; ↑ and ↓ to the next line, in
  the order of the page; past the end of a line, to what is there on the screen, another column or the menu. A group (the
  menu, tabs, options, a calendar) is one stop, on what is chosen, and so is a row, whose buttons → goes over. With nothing
  marked, ↑ and ↓ go straight to the rows, ← to the section's tabs or the menu, and → into the page. At the
  ends the mark stays.
- **Boxes.** An arrow only marks a box. Enter on it, or Tab, puts the cursor in, with its content selected; Esc takes it out
  and leaves the mark there, before the window it is in closes. With the cursor in a box the arrows are the text's, but for ↑
  and ↓ in a search box, which go to what it found (with nothing written in it, the four go out), and in a quantity. With something marked, all are the mark's. What is
  written with something marked and the cursor nowhere goes to the search box, if there is one.
- **Tab** goes from box to box, in the order of the page, from wherever the cursor or the mark is, and after the last one to the
  main button (`mainButton`), if it can be pressed; then round. One with `data-danger` waits until something is written in its
  window. Shift + Tab goes back. Where there is no box it is the browser's, but never out of the window on top.
- **`toMainBox()`**, when a screen opens: the cursor goes to its main box (`data-main-box`), at once or when it comes,
  unless the person presses something first or is writing elsewhere.
- **It never starts by itself on what does something,** but where the page says so (`data-mark-start`), and there it takes
  no Enter for its first 0.6 s: that one was meant for what was there before.
- **Enter opens what is marked, and nothing else:** neither the box nor the button with the cursor gets it. Without a
  mark, Enter is of whatever has the cursor.
- **The mark goes** with Esc, a click, writing, or when the cursor moves. If its row goes away, it passes to the one left
  in its place.
- **A held key acts once** (Enter, the space); the arrows do repeat. What comes less than 50 ms after
  another character is a barcode reader's: its Enter and its spaces press no button and its letters choose nothing, for
  which a letter alone waits those 50 ms. A button that is saving (`aria-busy`) is off.
- **Windows** (the last visible `[role=dialog]`, `[role=menu]` or `[aria-modal=true]`): only what is inside can be marked,
  and Tab does not leave it. Opened with a key, the cursor goes to its first box, or to the button that does not do it;
  in a menu or a list with one chosen, that option is marked and the cursor stays. When it closes, cursor and mark are where they were.
  Opened with the mouse, nothing moves. Closing it with Esc is the host's.
- **`toMenu()`** marks the open section and takes the cursor out of its box: each section then opens with its letter
  alone. Esc goes back. The section opened, the mark leaves the menu.
- **`openMore()`** gives the host the actions of the marked row that it says are «more», each with a letter.
- **Screen readers** hear what is marked: a box, by its label; a box that handles a list (`aria-controls`) points to its row with
  `aria-activedescendant`; the rest is said in a live region, with its place and how many there are. A table that draws only
  some of its rows says how many with `aria-rowcount` (its heading counts as one).

It does not listen to shortcuts: the host calls `toMenu` and `openMore` from its own (for example, the `shortcuts` module).

## What it reads in the HTML

| Attribute | What it says |
|---|---|
| `data-mark` | A row: one stop, with its buttons inside. `data-mark="columns"`, the cards of a board: ↑ and ↓ stay in the column. `data-mark="grid"`, the days of a calendar, inside a `data-mark-grid` |
| `data-mark-whole` | A row that is one thing: what it has is also in what Enter opens |
| `data-mark-start` | Where the mark starts when it appears by a key: a group with nothing chosen yet, or a window's button |
| `data-field` | What draws the border of a box with more in it (an icon, a unit): the mark goes around it |
| `data-steps` | A quantity, with its «−» and «+»: its box is enough, and handles ← and → itself |
| `data-help` | A «?»: ↓ passes over it, ↑ stops at it |
| `data-mark-main` | Inside something marked, what Enter clicks instead |
| `data-letters` | The menu |
| `data-key` | In the menu, or in a menu that opens over the page, the letter that chooses it alone |
| `data-tabs` | A group of tabs, where → goes into the page: the section's, with `[role=tab]`, or one inside the screen that changes what it shows (views, filters), with `[role=radio]` |
| `data-cancel` | In a window that asks something, the button that does not do it |
| `data-more` | A button or a box of the row, or of the page, that goes in «more»; its value, if it has one, is its name there |
| `data-main-box` | The main box of a screen, for `toMainBox()` |
| `data-own-keys` | It uses the keys itself (a drawing): with the cursor in it they are all its own. Esc, if it does not use it, takes the cursor out |
| `data-more-rows` | A button that brings more rows: pressed with the keyboard, the mark goes to the first new one |
| `data-danger` | It deletes, charges or takes something away: with `data-more`, or on a main button, for Tab |

Also `aria-expanded="true"` on a box whose own list or calendar is open (Esc is of that), `aria-current`, `aria-selected` and `aria-checked` (the open section and tab), `disabled` and `inert`. What is off,
hidden or inert is passed over. The module writes `data-marked`, `data-mark-box`, `data-keyboard-said`,
`aria-activedescendant` and, when it needs one, an `id`.

## Example

A whole page, without a build step beyond turning the TypeScript into JavaScript. The host's end-to-end tests run it.

```html
<!doctype html>
<html lang="en">
  <head>
    <title>Notes</title>
    <link rel="stylesheet" href="./keyboard-navigation/client/mark.css" />
    <style>
      ul { --mark-gap: -2px; }
    </style>
  </head>
  <body>
    <nav data-letters>
      <button data-mark data-key="n" aria-current="page">Notes</button>
      <button data-mark data-key="t">Trash</button>
    </nav>
    <main>
      <input type="search" aria-label="Find" aria-controls="notes" />
      <ul id="notes">
        <li data-mark>
          <button data-mark-main>First note</button> <button data-more>Copy</button>
          <button data-more data-danger>Delete</button>
        </li>
        <li data-mark><button data-mark-main>Second note</button></li>
      </ul>
      <button id="add">Add</button>
      <p id="log"></p>
    </main>
    <script type="module">
      import { moreItems } from "./keyboard-navigation/client/moreItems.js";
      import { startNavigation } from "./keyboard-navigation/client/startNavigation.js";

      const log = document.getElementById("log");
      document.querySelector("main").onclick = ({ target }) => {
        if (target.matches("button")) log.append(`${target.textContent}. `);
      };

      const drawMore = ({ buttons }) => {
        const menu = document.createElement("div");
        menu.setAttribute("role", "menu");
        for (const { name, letter, run } of moreItems(buttons)) {
          const option = document.createElement("button");
          option.append(`${name} (${letter})`);
          option.dataset.mark = "";
          option.dataset.key = letter;
          option.onclick = () => {
            menu.remove();
            run();
          };
          menu.append(option);
        }
        document.body.append(menu);
      };

      const navigation = startNavigation({
        isOn: () => matchMedia("(hover: hover)").matches,
        say: (name, at, count) => (count ? `${name}, ${at} of ${count}` : name),
        onMenu: (isIn) => document.body.classList.toggle("shows-letters", isIn),
        drawMore,
        mainButton: "#add",
      });
      addEventListener("keydown", (event) => {
        if (event.altKey && event.key === "0") navigation.toMenu();
        if (event.altKey && event.key === ".") navigation.openMore();
      });
    </script>
  </body>
</html>
```

## Files and functions

```
client/   browser TypeScript, no framework
  startNavigation.ts   startNavigation({ isOn, say, onMenu, drawMore, mainButton }) → { toMenu, openMore, toMainBox, marked, stop }: the only
                       entry; NavigationSetup, Navigation
  stops.ts             what the arrows stop at: controls, groups and rows; itemsAround, menuHome
  places.ts            where things are drawn: what is beside, and what is nearest that way
  zones.ts             nextMark(key, now): where each arrow goes
  start.ts             startIn, startAmong: where the mark starts by itself
  marks.ts             mark, marked, unmark, marksIn; «keyboard:mark» on the document when it changes
  boxes.ts             isBox: where something is written; isKeyOfField: when an arrow is the text's or the field's
  cursor.ts            the cursor into a box that is marked, and out of it
  mainBox.ts           createMainBox: the cursor in the main box of a screen that opens
  oneAction.ts         createOneAction: a held key or a reader's glued Enter is one too many
  tabBoxes.ts          createTabBoxes: Tab from box to box, and to the main button
  tabInside.ts         keepTabInside: with no box, Tab goes round inside the window on top
  windows.ts           watchWindows: with the keyboard, the cursor goes into a window and comes back
  menuLetters.ts       watchMenu, chooseByLetter: to the menu and back, and the letters alone
  moreOf.ts            moreNow: «more» of the marked row; More
  moreItems.ts         moreItems: each of its actions with its letter, for whoever draws them; MoreItem
  markBox.ts           drawMarks: the frame over what is marked, one in each window
  markFrame.ts         placeBox: where it goes and how much of it shows
  mark.css             its look
  announce.ts          announceMarks: what a screen reader hears
  keepMark.ts          keepMark: when the marked row goes away, the one left in its place
  moreRows.ts          watchMoreRows: to the first of the rows a button brought
  onceThere.ts         onceThere: what is about to come on the page, once it is there
  watchPage.ts         watchPage: what comes and goes on the page
  layers.ts            openLayer, topLayer, layerOf, isUsable
```

## Plugging it in, step by step

1. **HTML:** put the attributes. A row that opens something needs a button with its name (`data-mark-main`), so Tab
   reaches it too.
2. **Look:** load `mark.css` and set, where it fits, `--mark-color`, `--mark-radius`, `--mark-time` (0ms: it does not
   glide), `--mark-layer` (its z-index over the page; over a window, one more than the window's) and `--mark-gap`.
3. **Start** it once, after the page is drawn, with `isOn` telling whether it is a computer. `stop()` undoes everything.
4. **`onMenu(true)`:** show the letters and every section, the ones folded away included. The module then marks the open
   one.
5. **`drawMore`:** draw `moreItems(buttons)` as a `[role=menu]`, each option with `data-mark` and `data-key`; choosing one closes the
   menu and calls its `run`. Close it with Esc.
6. **Your own key handlers:** `preventDefault` a key you used, and the module leaves it. A handler on the whole page must
   skip a key with `defaultPrevented`.
7. **Lint rule:** `client/` imports only itself; only the host's screens import it.

## Tests

The module's own tests run without the host, on an invented page in a simulated browser (`happy-dom`), at 100 % coverage.
A simulated browser draws nothing and has no keys of its own, so the host must have, in a real one:

- the example above (in Ferrebress, `tests/e2e/keyboardNavigationAlone.spec.ts`);
- that each screen is used from beginning to end with the keyboard, and that everything that can be clicked is reached;
- a screenshot of the mark on the menu, the tabs and a row.

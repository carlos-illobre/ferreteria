# Shortcuts module: Alt and a letter, which each person can change

For the AI agent of **another project** that wants keyboard shortcuts in its web application, on a computer. Read only
this folder: the module knows nothing of the application it lives in (Ferrebress, ADR-0058), needs no framework, and
neither saves nor draws anything itself. Copy `src/modules/shortcuts/` as it is.

## What it does

- **A shortcut does what a click on its button does.** The host has one table of actions (data only) and writes
  `data-shortcut="<id>"` on each button. Without the button (no permission, another screen) or with it disabled, the key
  does nothing. A box to write in gets the cursor instead of the click.
- **Alt and a letter, a digit or the dot.** Never D, E nor F, which are the browser's; no Ctrl, Shift nor function keys.
  Letters come from the physical key, so they work with any layout. AltGr is not Alt: it writes as always. They also work
  with the cursor in a box, which keeps it, and write nothing there.
- **Alt and the number pad** write a character in Windows (Alt + 64 is @): from its first digit until Alt comes up, every
  key is the browser's.
- **A held key acts once,** also if Alt comes up first. A key that was used is `defaultPrevented`; one that is nobody's
  goes on.
- **Pressed twice by mistake, it does one thing.** Only a click is held back; what moves the cursor and what the table
  marks `isHarmless` (undo, going to a tab) always pass. After a shortcut, a screen or a window that appears takes no
  click for 600 ms, counted since it is there: a screen that arrives late too. The same key waits 600 ms, or 250 ms
  if the table marks it `isInARow` (taking one row out after another). Writing, a click of the mouse or Enter ends the wait. The numbers are in `onePress.ts`.
- **What was typed is kept first:** the cursor leaves the box and comes back before the button is clicked, as when a
  click takes it out.
- **What has neither undo nor confirmation** (`isToButton`) only takes the cursor to its button: Enter does it.
- **With a window open** (the last visible `[role=dialog]`, `[role=menu]` or `[aria-modal=true]`) only what has its
  button inside it works, and Alt + P is always `data-shortcut="window.main"`, its main button. If that button is the only
  protection of what it does («Delete the role»), it also carries `data-shortcut-ask`: it gets the cursor, not the click.
- **The letters:** while Alt is held the host is told which key goes on which button, and draws it as it likes.
- **Each person's keys:** the host passes what the person changed. A key repeats in different screens; one of the whole
  app repeats in none. When a new key of the table clashes with one the person chose, theirs wins and the other action
  is left without a key.

It does not read who may do what, nor save the choices: the host's server decides the first, and its own route does the
second.

## What it reads in the HTML

| Attribute | What it says |
|---|---|
| `data-shortcut="<id>"` | The button or box of that action. Several may carry the same id: the first that can be used |
| `data-shortcut="window.main"` | The main button of a window: Alt + P |
| `data-shortcut-ask` | It only gets the cursor |

What is `disabled`, `aria-disabled`, `aria-busy`, `inert` or not visible is passed over.

## A minimal page

It works as it is, with any bundler that reads TypeScript:

```html
<button data-shortcut="app.theme" onclick="document.body.classList.toggle('dark')">Theme</button>
<input type="search" data-shortcut="notes.find" />
<ul>
  <li class="current">Milk <button data-shortcut="notes.delete" onclick="this.parentElement.remove()">Delete</button></li>
</ul>
<button data-shortcut="notes.save" onclick="document.title = 'Saved'">Save</button>
<script type="module" src="./main.ts"></script>
```

```ts
// main.ts
import type { ShortcutPlace } from "./shortcuts/shared/types";
import { startShortcuts } from "./shortcuts/client/startShortcuts";

const table: ShortcutPlace[] = [
  { id: "app", name: "Everywhere", actions: [{ id: "app.theme", name: "Theme", keys: "Alt+T" }] },
  {
    id: "notes",
    name: "Notes",
    actions: [
      { id: "notes.find", name: "Find", keys: "Alt+B" },
      { id: "notes.save", name: "Save", keys: "Alt+P" },
      { id: "notes.delete", name: "Delete", keys: "Alt+X", isOfRow: true, isInARow: true },
    ],
  },
];

let letters: HTMLElement[] = [];
startShortcuts({
  isOn: () => true,
  table,
  choices: [],
  place: () => "notes",
  row: () => document.querySelector(".current"),
  showKeys: (keys) => {
    letters.forEach((letter) => letter.remove());
    letters = keys.map(({ button, keys: combo }) => {
      const letter = document.createElement("kbd");
      const { left, top } = button.getBoundingClientRect();
      letter.textContent = combo.replace("Alt+", "");
      letter.style.cssText = `position: fixed; left: ${left}px; top: ${top}px; pointer-events: none`;
      document.body.append(letter);
      return letter;
    });
  },
});
```

## Files and functions

```
shared/   plain TypeScript (valibot only): the host's server may import it
  types.ts          ShortcutAction { id, name, keys, isOfRow?, isInARow?, isToButton?, isHarmless?, run? }, ShortcutPlace { id, name, actions },
                    appPlace ("app": everywhere), Choice { action, keys }: only what a person changed
  combo.ts          comboOf(keyPress): one way to write a combination («Alt+K»)
  normalizeCombo.ts normalizeCombo(text): a combination written in any way, as comboOf writes it
  comboText.ts      comboText(combo): as a person reads it («Alt + K»)
  canBeChosen.ts    canBeChosen(combo): whether a person can choose it
  allowed.ts        whyNotAllowed(combo) → "browser" | "navigation" | "shape" | null (it can be chosen)
  keymap.ts         resolveKeymap(table, choices) → the key of each action
  swapKeys.ts       clashOf(table, choices, asked) → who has that
                    key; swapKeys(table, choices, asked) → the new choices, whoever had it taking the one left
  choicesSchema.ts  choicesSchema: what the host's route receives, with its limits; maxChoices
client/   browser TypeScript, no framework
  startShortcuts.ts   startShortcuts(setup) → stop() → whether the letters were shown: the only entry; ShortcutsSetup
  captureKey.ts       captureKey(onKey, isForPage?) → cancel(): waits for one key, with the shortcuts off
  capturing.ts        whether a key is awaited: the shortcuts are off meanwhile
  activeShortcuts.ts  which shortcuts work now: the screen's, the whole app's, the window's
  onePress.ts         a shortcut pressed twice by mistake is one
  keepTyped.ts        what was typed in a box is kept before the click
  buttons.ts          the window on top, the button of an action, the click or the cursor
  pageFixtures.ts     the invented page of the module's tests
```

## Plugging it in, step by step

1. **The table,** one file of data: a place per screen, and `appPlace` for the whole app. An action with no key has
   `keys: null`: the person can give it one. `run` is only for what has no button on the page (go to the menu); it waits
   while a window is open. Pass the same table everywhere, with only what the person may do: what they may not is
   neither in their list nor in a clash.
2. **The attributes,** one per button.
3. **`startShortcuts`,** once, when the page is up. `isOn` is read on each key (false on a phone). `place()` is the id of
   the screen that is open and `row()` the row of the actions `isOfRow`. When the choices change, call `stop()` and start
   again with what it returned as `isAltHeld`: with Alt still down, the letters stay, with the new keys.
4. **Saving the choices:** the route takes the account from the session, never from the body, checks it with
   `choicesSchema` and saves the whole list. An id the table no longer has is ignored.
5. **The screen to change them:**
   - `captureKey(({ keys, why }) => …)` when an action is touched. `keys` is `"Escape"`: leave it as it was. `why` says
     what to answer: the browser uses it, it is for moving around, or it is not Alt and a letter. It takes one key: to
     wait for another, call it again. Call its `cancel()` if the screen closes. `isForPage(keys)`: those the page gets
     meanwhile, such as Tab and Enter to reach a button that offers to swap.
   - `clashOf(table, choices, { action, keys })`: empty, it is free. Otherwise, who has it: offer to swap.
   - `swapKeys(table, choices, { action, keys })` gives the new choices in both cases. Back to the table's key is asking
     for it: what equals the table is no choice, so nothing is saved of it.

## Limits

- `button.click()` does not take the cursor out of its box: a page that saves a box when it loses the focus has to save
  it in the button's action too.
- A shortcut whose button is inside a closed menu does nothing.
- What the browser keeps for itself never reaches the page: try the table in the browser and the computer it is for.

## Libraries

- `client/`: none (only the DOM)

`shared/` uses only `valibot`. The tests run with `vitest` and `happy-dom`.

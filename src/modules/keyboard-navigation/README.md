# Keyboard navigation module: the arrows move a mark, the text cursor stays

For the AI agent of **another project** that wants its web application used with the keyboard on a computer. Read only
this folder: the module knows nothing of the application it lives in, needs no framework and has no dependencies
(ADR-0058, `docs/adr/0058-teclado.md`).

Two things are never confused: the **text cursor** (the browser's focus: Tab moves it through boxes and buttons) and the
**mark** (the arrows move it through the menu, the tabs and the rows, never onto a button).

## What it reads in the HTML

| Attribute | What it says |
|---|---|
| `data-mark` | The arrows can mark it; Enter clicks it |
| `data-mark-main` | Inside something marked, what Enter clicks instead |
| `data-letters` | The menu |
| `data-tabs` | The tabs: its `[role=tab]` |
| `data-cancel` | In a window that asks something, the button that does not do it: the cursor starts there |

The window on top is the last visible `[role=dialog]`, `[role=menu]` or `[aria-modal=true]`: while it is open, only what
is inside it can be marked. What is `disabled`, `inert` or not visible is passed over.

## Files and functions

```
client/   browser TypeScript, no framework
  startNavigation.ts   startNavigation({ isOn, say }) → { stop, marked }: the only entry
  marks.ts             mark, marked, unmark, marksIn; «keyboard:mark» on the document when it changes
  zones.ts             nextMark(key): menu, tabs and rows
  boxes.ts             isKeyOfField: when an arrow is the text's or the field's
  oneAction.ts         createOneAction: a held key or a reader's glued Enter is one too many
  tabInside.ts         keepTabInside: Tab goes round inside the window on top
  windows.ts           watchWindows: with the keyboard, the cursor goes into a window and comes back
  markBox.ts           drawMarks: the frame over what is marked, one in each window
  markFrame.ts         placeBox: where it goes and how much of it shows
  mark.css             its look: --mark-color, --mark-radius, --mark-time, --mark-layer, --mark-gap
  announce.ts          announceMarks: what a screen reader hears
  keepMark.ts          keepMark: when the marked row goes away, the one left in its place
  layers.ts            openLayer, topLayer, layerOf, isUsable
```

// The invented notes app of the module's tests: its table, its page and the keys pressed on it.
import type { ShortcutPlace } from "../shared/types";

export const tableOf = (done: string[]): ShortcutPlace[] => [
  {
    id: "app",
    name: "Everywhere",
    actions: [
      { id: "app.menu", name: "Go to the menu", keys: "Alt+0", run: () => void done.push("menu") },
      { id: "app.hide", name: "Hide", keys: "Alt+I", isHarmless: true },
    ],
  },
  {
    id: "notes",
    name: "Notes",
    actions: [
      { id: "notes.find", name: "Find", keys: "Alt+B" },
      { id: "notes.save", name: "Save", keys: "Alt+P" },
      { id: "notes.discard", name: "Discard", keys: "Alt+L", isToButton: true },
      { id: "notes.delete", name: "Delete", keys: "Alt+X", isOfRow: true, isInARow: true },
      { id: "notes.print", name: "Print", keys: null },
    ],
  },
  { id: "tasks", name: "Tasks", actions: [{ id: "tasks.done", name: "Done", keys: "Alt+K" }] },
];

export const pageHtml = `
  <button id="hide" data-shortcut="app.hide">Hide</button>
  <main>
    <input id="find" type="search" data-shortcut="notes.find" />
    <ul>
      <li id="one">One <button id="delete-one" data-shortcut="notes.delete">Delete</button></li>
      <li id="two">Two <button id="delete-two" data-shortcut="notes.delete">Delete</button></li>
    </ul>
    <button id="save" data-shortcut="notes.save">Save</button>
    <button id="discard" data-shortcut="notes.discard">Discard</button>
    <button id="print" data-shortcut="notes.print">Print</button>
    <button id="done" data-shortcut="tasks.done">Done</button>
  </main>`;

// Draws it; the ids of what is clicked, in order.
export const draw = (html: string): string[] => {
  document.body.innerHTML = html;
  const clicks: string[] = [];
  document.body.onclick = (event) => void clicks.push((event.target as Element).id);
  return clicks;
};

export const byId = (id: string): HTMLElement => document.getElementById(id) as HTMLElement;

// Each key comes a second after the one before, unless soon() says how many ms. clock: what performance.now() has to say.
let now = 0;
export const clock = (): number => now;
export const later = (ms: number): void => void (now += ms);
let gap: number | null = null;
export const soon = (ms: number): void => void (gap = ms);

const send = (type: string, init: KeyboardEventInit): KeyboardEvent => {
  const event = new KeyboardEvent(type, { bubbles: true, cancelable: true, ...init });
  now += gap ?? 1000;
  gap = null;
  Object.defineProperty(event, "timeStamp", { value: now });
  (document.activeElement as Element).dispatchEvent(event);
  return event;
};
const codeOf = (key: string): string => {
  if (/^[a-z]$/i.test(key)) return `Key${key.toUpperCase()}`;
  return /^\d$/.test(key) ? `Digit${key}` : key;
};

export const press = (key: string, more: KeyboardEventInit = {}): KeyboardEvent =>
  send("keydown", { key, code: codeOf(key), ...more });
export const pressAlt = (key: string, more: KeyboardEventInit = {}): KeyboardEvent =>
  press(key, { altKey: true, ...more });
export const release = (key: string, more: KeyboardEventInit = {}): KeyboardEvent =>
  send("keyup", { key, code: codeOf(key), ...more });

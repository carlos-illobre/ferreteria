// The invented page of the module's tests: a menu, tabs, a search box, rows and a button, and the keys pressed on it.
import type { NavigationSetup } from "./startNavigation";

export const press = (key: string, on?: Element | null, more: KeyboardEventInit = {}): KeyboardEvent => {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...more });
  ((on ?? document.activeElement) as Element).dispatchEvent(event);
  return event;
};

export const menuHtml = `
  <nav data-letters>
    <button id="notes" data-mark data-key="n">Notes</button>
    <button id="tasks" data-mark data-key="t" aria-current="true">Tasks</button>
  </nav>`;
export const tabsHtml = `
  <div data-tabs>
    <button id="today" role="tab" aria-selected="false">Today</button>
    <button id="later" role="tab" aria-selected="true">Later</button>
  </div>`;
// Tabs inside the screen, of what one of its cards shows.
export const viewsHtml = `
  <div data-tabs>
    <button id="owed" role="radio" aria-checked="false">Owed</button>
    <button id="paid" role="radio" aria-checked="true">Paid</button>
  </div>`;
export const rowsHtml = `
  <main>
    <input id="find" type="search" aria-label="Find" />
    <ul><li id="one" data-mark>One</li><li id="two" data-mark>Two</li></ul>
    <button id="pay">Pay</button>
  </main>`;
// A search box with what it found, and a form: a box, a quantity, a text of several lines and its button.
export const formHtml = `
  <input id="find" type="search" value="nails" />
  <ul><li id="one" data-mark>One</li></ul>
  <input id="price" value="100" />
  <span data-steps><button>-</button><input id="many" value="3" /><button>+</button></span>
  <textarea id="note">Two lines</textarea>
  <button id="save">Save</button>`;

// Where each control is drawn: the test's browser lays nothing out. The menu, a column at the left; the rest at its right, one
// under the other; what is in a group ([data-tabs], [role=radiogroup], [data-line]) or in a row, side by side.
const controls = "button, input, textarea, summary, a, [data-mark]";
const lineOf = (element: Element): Element =>
  element.closest("[data-tabs], [role=radiogroup], [data-line]") ?? element.closest("[data-mark]") ?? element;
const isIn = (element: Element): boolean => element.closest("[data-letters]") !== null;
const all = (within: Element): Element[] => [...within.querySelectorAll(controls)];
const placeOf = (element: Element): DOMRect => {
  if (!element.matches(controls)) return aroundOf(all(element));
  const others = all(document.body).filter((one) => isIn(one) === isIn(element));
  if (isIn(element)) return new DOMRect(0, others.indexOf(element) * 50, 100, 40);
  const line = lineOf(element);
  const y = [...new Set(others.map(lineOf))].indexOf(line) * 50;
  if (element === line) return new DOMRect(200, y, 500, 40);
  const inLine = others.filter((one) => lineOf(one) === line && one !== line);
  return new DOMRect(200 + inLine.indexOf(element) * 60, y, 50, 40);
};
const aroundOf = (some: Element[]): DOMRect => {
  const places = some.map((one) => one.getBoundingClientRect());
  const [left, top] = [Math.min(...places.map(({ x }) => x)), Math.min(...places.map(({ y }) => y))];
  const [right, bottom] = [
    Math.max(...places.map((place) => place.right)),
    Math.max(...places.map((place) => place.bottom)),
  ];
  return new DOMRect(left, top, right - left, bottom - top);
};
Element.prototype.getBoundingClientRect = function (this: Element) {
  return placeOf(this);
};
document.elementFromPoint = () => document.body;

// Draws it; the ids of what is clicked, in order.
export const draw = (html: string): string[] => {
  document.body.innerHTML = html;
  const clicks: string[] = [];
  document.body.onclick = (event) => void clicks.push((event.target as Element).id);
  return clicks;
};

export const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
export const markedId = (): string | undefined => document.querySelector("[data-marked]")?.id;
const ignore = (): void => undefined;
// The invented host, always on; a test changes what it looks at.
export const host: NavigationSetup = {
  isOn: () => true,
  say: (name, at, count) => `${name}, ${at} of ${count}`,
  onMenu: ignore,
  drawMore: ignore,
  mainButton: "[data-main]",
};
// A letter alone waits a moment, to see that no reader is typing.
export const alone = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 60));
// What the module sees of a change of the page comes right after it.
export const seen = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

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
};
// A letter alone waits a moment, to see that no reader is typing.
export const alone = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 60));
// What the module sees of a change of the page comes right after it.
export const seen = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

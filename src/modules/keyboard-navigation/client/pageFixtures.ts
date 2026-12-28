// The invented page of the module's tests: a menu, tabs, a search box, rows and a button, and the keys pressed on it.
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
export const say = (name: string, at: number, count: number): string => `${name}, ${at} of ${count}`;
// What the module sees of a change of the page comes right after it.
export const seen = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

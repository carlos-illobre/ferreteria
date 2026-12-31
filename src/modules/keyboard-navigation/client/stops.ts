// RF-TE-04: what the arrows stop at: every control of the page or, with a window open, of the window. A group (the menu,
// tabs, options, the days of a calendar) and a row with its buttons are each one stop, with more inside.
import { isUsable, topLayer } from "./layers";
import { home } from "./marks";

export const menu = "[data-letters]";
const groups = `${menu}, [data-tabs], [role=radiogroup], [role=tablist], [data-mark-grid]`;
const row = "[data-mark]";
const controls = `[data-own-keys], a[href], button, input, select, textarea, summary, [tabindex="0"], [contenteditable], ${row}`;
// Of a quantity its box is enough, where ← and → are its own; what has its own keys is one stop, to go into it; and a row
// has its name on it.
const passed = `[data-steps] button, [data-own-keys] *, ${row} [data-mark-main]`;

export const all = (selector: string, root: ParentNode = topLayer()): HTMLElement[] => [
  ...root.querySelectorAll<HTMLElement>(selector),
];
const controlsIn = (root?: ParentNode): HTMLElement[] =>
  all(controls, root).filter((one) => !one.matches(passed));

export const isInMenu = (element: Element): boolean => element.closest(menu) !== null;
export const groupOf = (element: Element): HTMLElement | null => element.closest<HTMLElement>(groups);
export const membersOf = (group: Element): HTMLElement[] => controlsIn(group).filter(isUsable);

// The row a button is in. Where the mark starts (the profit that is missing) is a stop of its own.
export const rowAround = (element: Element): HTMLElement | null =>
  element.closest("[data-mark-start]") ? null : (element.parentElement as Element).closest<HTMLElement>(row);
export const isRow = (element: Element): boolean => element.matches(row) && !isInMenu(element);
export const rows = (): HTMLElement[] => all(row).filter(isRow);
// The row and its buttons; whole ([data-mark-whole]), only the row: they are in what Enter opens.
export const insideOf = (own: HTMLElement): HTMLElement[] =>
  own.matches("[data-mark-whole]") ? [own] : [own, ...membersOf(own).filter((one) => rowAround(one) === own)];

export const stopOf = (element: HTMLElement): HTMLElement =>
  rowAround(element) ?? groupOf(element) ?? element;
export const stops = (): HTMLElement[] => [...new Set(controlsIn().map(stopOf))];

// Where the mark stands in a stop: of a group, on what is open or chosen.
export const standIn = (stop: HTMLElement): HTMLElement | undefined => {
  if (stop.matches(groups)) return home(membersOf(stop));
  return isUsable(stop) ? stop : undefined;
};
// A list may be long: nothing is asked of the ones after it.
export const firstIn = (some: HTMLElement[]): HTMLElement | undefined => {
  const next = some.find(standIn);
  return next && standIn(next);
};

export const menuHome = (): HTMLElement | undefined => home(all(`${menu} ${row}`).filter(isUsable));

// What is told with the one marked: its group, or the rows; a control alone, nothing.
export const itemsAround = (element: HTMLElement): HTMLElement[] => {
  const group = groupOf(element);
  if (group) return membersOf(group);
  return isRow(element) ? rows().filter(isUsable) : [];
};

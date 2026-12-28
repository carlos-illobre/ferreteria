// RF-TE-05: where each arrow takes the mark. Three zones: the menu ([data-letters]), the tabs ([data-tabs]) and the
// rows, everything else that can be marked. With a window open there is one zone: what is inside it.
import { nextInColumns, nowInColumns } from "./columns";
import { isUsable, openLayer } from "./layers";
import { allMarksIn, marksIn } from "./marks";

export type ArrowKey = "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight";
type Next = HTMLElement | undefined;
type Now = HTMLElement | null;
type Zone = "menu" | "tabs" | "rows";

const isInside = (selector: string, element: Element): boolean => element.closest(selector) !== null;

const usable = (selector: string): HTMLElement[] =>
  [...document.querySelectorAll<HTMLElement>(selector)].filter(isUsable);
const menuItems = (): HTMLElement[] => usable("[data-letters] [data-mark]");
const tabs = (): HTMLElement[] => usable("[data-tabs] [role=tab]");
const allRows = (): HTMLElement[] =>
  allMarksIn(document.body).filter((element) => !isInside("[data-letters], [data-tabs]", element));
const rows = (): HTMLElement[] => allRows().filter(isUsable);
const firstRow = (): Next => allRows().find(isUsable);

const isOpenOne = (element: Element): boolean =>
  element.matches('[aria-selected="true"], [aria-current]:not([aria-current="false"])');
// The section or the tab that is open, or the first.
const home = (items: HTMLElement[]): Next => items.find(isOpenOne) ?? items[0];

export const menuHome = (): Next => home(menuItems());

// From what is marked, or from the end the arrow comes from, the first one that will do: a list may be long, and nothing
// is asked of the rest of it.
const beside = (items: HTMLElement[], step: 1 | -1, now: Now): Next => {
  const from = now ? items.indexOf(now) : step === 1 ? -1 : items.length;
  const ahead = step === 1 ? items.slice(from + 1) : items.slice(0, Math.max(from, 0)).reverse();
  return ahead.find(isUsable);
};
const moves: Record<Zone | "none", Record<ArrowKey, (now: Now) => Next>> = {
  menu: {
    ArrowUp: (now) => beside(menuItems(), -1, now),
    ArrowDown: (now) => beside(menuItems(), 1, now),
    ArrowLeft: () => undefined,
    ArrowRight: () => home(tabs()) ?? firstRow(),
  },
  tabs: {
    ArrowUp: () => undefined,
    ArrowDown: firstRow,
    ArrowLeft: (now) => beside(tabs(), -1, now) ?? menuHome(),
    ArrowRight: (now) => beside(tabs(), 1, now),
  },
  rows: {
    ArrowUp: (now) => beside(allRows(), -1, now),
    ArrowDown: (now) => beside(allRows(), 1, now),
    ArrowLeft: menuHome,
    ArrowRight: menuHome,
  },
  none: {
    ArrowUp: (now) => beside(allRows(), -1, now),
    ArrowDown: (now) => beside(allRows(), 1, now),
    ArrowLeft: () => home(tabs()) ?? menuHome(),
    ArrowRight: () => home(tabs()) ?? menuHome(),
  },
};

const zoneOf = (element: Element): Zone => {
  if (isInside("[data-letters]", element)) return "menu";
  return isInside("[data-tabs]", element) ? "tabs" : "rows";
};

const zoneItems: Record<Zone, () => HTMLElement[]> = { menu: menuItems, tabs, rows };

// What the arrows walk where this one is: its section, its tabs, its rows or its window.
export const itemsAround = (element: Element): HTMLElement[] => {
  const layer = openLayer();
  return layer ? marksIn(layer) : zoneItems[zoneOf(element)]();
};

const inLayer = (layer: Element, key: ArrowKey, now: Now): Next => {
  if (key === "ArrowLeft" || key === "ArrowRight") return undefined;
  return beside(allMarksIn(layer), key === "ArrowDown" ? 1 : -1, now);
};

// From the first column of the page, ← goes to the menu, as from any row.
const besideColumns = (now: HTMLElement, key: ArrowKey): Next => {
  const next = nextInColumns(now, key);
  return !next && key === "ArrowLeft" && !openLayer() ? menuHome() : next;
};

// Where the arrow takes the mark from what is marked now; undefined: it stays where it is.
export const nextMark = (key: ArrowKey, now: Now): Next => {
  const inColumns = nowInColumns(now);
  if (inColumns) return besideColumns(inColumns, key);
  const layer = openLayer();
  if (layer) return inLayer(layer, key, now);
  return moves[now ? zoneOf(now) : "none"][key](now);
};

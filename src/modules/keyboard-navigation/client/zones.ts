// RF-TE-05: where each arrow takes the mark. Three zones: the menu ([data-letters]), the tabs ([data-tabs]) and the
// rows, everything else that can be marked. With a window open there is one zone: what is inside it.
import { nextInColumns, nowInColumns } from "./columns";
import { isUsable, openLayer } from "./layers";
import { marked, marksIn } from "./marks";

export type ArrowKey = "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight";
type Next = HTMLElement | undefined;
type Zone = "menu" | "tabs" | "rows";

const isInside = (selector: string, element: Element): boolean => element.closest(selector) !== null;

const menuItems = (): HTMLElement[] =>
  marksIn(document.body).filter((element) => isInside("[data-letters]", element));
const tabs = (): HTMLElement[] =>
  [...document.querySelectorAll<HTMLElement>("[data-tabs] [role=tab]")].filter(isUsable);
const rows = (): HTMLElement[] =>
  marksIn(document.body).filter((element) => !isInside("[data-letters], [data-tabs]", element));

const isOpenOne = (element: Element): boolean =>
  element.matches('[aria-selected="true"], [aria-current]:not([aria-current="false"])');
// The section or the tab that is open, or the first.
const home = (items: HTMLElement[]): Next => items.find(isOpenOne) ?? items[0];

export const menuHome = (): Next => home(menuItems());

const beside = (items: HTMLElement[], step: 1 | -1): Next => {
  const now = marked();
  if (!now) return step === 1 ? items[0] : items.at(-1);
  return items[items.indexOf(now) + step];
};

const moves: Record<Zone | "none", Record<ArrowKey, () => Next>> = {
  menu: {
    ArrowUp: () => beside(menuItems(), -1),
    ArrowDown: () => beside(menuItems(), 1),
    ArrowLeft: () => undefined,
    ArrowRight: () => home(tabs()) ?? rows()[0],
  },
  tabs: {
    ArrowUp: () => undefined,
    ArrowDown: () => rows()[0],
    ArrowLeft: () => beside(tabs(), -1) ?? menuHome(),
    ArrowRight: () => beside(tabs(), 1),
  },
  rows: {
    ArrowUp: () => beside(rows(), -1),
    ArrowDown: () => beside(rows(), 1),
    ArrowLeft: menuHome,
    ArrowRight: menuHome,
  },
  none: {
    ArrowUp: () => beside(rows(), -1),
    ArrowDown: () => beside(rows(), 1),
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

const inLayer = (layer: Element, key: ArrowKey): Next => {
  if (key === "ArrowLeft" || key === "ArrowRight") return undefined;
  return beside(marksIn(layer), key === "ArrowDown" ? 1 : -1);
};

// From the first column of the page, ← goes to the menu, as from any row.
const besideColumns = (now: HTMLElement, key: ArrowKey): Next => {
  const next = nextInColumns(now, key);
  return !next && key === "ArrowLeft" && !openLayer() ? menuHome() : next;
};

// Where the arrow takes the mark; undefined: it stays where it is.
export const nextMark = (key: ArrowKey): Next => {
  const inColumns = nowInColumns();
  if (inColumns) return besideColumns(inColumns, key);
  const layer = openLayer();
  if (layer) return inLayer(layer, key);
  const now = marked();
  return moves[now ? zoneOf(now) : "none"][key]();
};

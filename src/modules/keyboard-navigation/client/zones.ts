// RF-TE-05: where each arrow takes the mark: the menu ([data-letters]) and, beside it, what is walked from top to bottom
// in the order of the page: the rows and each group of tabs ([data-tabs]), one stop whatever it has. With a window open,
// only what is inside it.
import { nextInColumns, nowInColumns } from "./columns";
import { isUsable, openLayer } from "./layers";
import { allMarksIn, marksIn } from "./marks";

export type ArrowKey = "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight";
type Next = HTMLElement | undefined;
type Now = HTMLElement | null;
type Moves = Record<ArrowKey, (now: Now) => Next>;
type Zone = "menu" | "tabs" | "rows";

const group = "[data-tabs]";
const groupOf = (element: Element): Element | null => element.closest(group);
const isInMenu = (element: Element): boolean => element.closest("[data-letters]") !== null;

const all = (selector: string, root: ParentNode = document): HTMLElement[] => [
  ...root.querySelectorAll<HTMLElement>(selector),
];
const menuItems = (): HTMLElement[] => all("[data-letters] [data-mark]").filter(isUsable);
const tabsIn = (tabs: Element): HTMLElement[] => all("[role=tab], [role=radio]", tabs).filter(isUsable);
const tabsAround = (tab: Now): HTMLElement[] => tabsIn(groupOf(tab as Element) as Element);
const stops = (selector = `[data-mark], ${group}`): HTMLElement[] =>
  all(selector).filter((element) => !isInMenu(element));
const rows = (): HTMLElement[] => stops("[data-mark]");

const isOpenOne = (element: Element): boolean =>
  element.matches(
    '[aria-selected="true"], [aria-checked="true"], [aria-current]:not([aria-current="false"])',
  );
// The section or the tab that is open, or the first.
const home = (items: HTMLElement[]): Next => items.find(isOpenOne) ?? items[0];

export const menuHome = (): Next => home(menuItems());

// Where the mark stands in a stop: of a group of tabs, on the open one.
const standIn = (stop: HTMLElement): Next => {
  if (stop.matches(group)) return home(tabsIn(stop));
  return isUsable(stop) ? stop : undefined;
};

// From what is marked, or from the end the arrow comes from, the first one that will do: a list may be long, and nothing
// is asked of the rest of it.
const beside = (items: HTMLElement[], step: 1 | -1, now?: Element | null): Next => {
  const at = items.indexOf(now as HTMLElement);
  const ahead = step === 1 ? items.slice(at + 1) : items.slice(0, now ? at : undefined).reverse();
  const next = ahead.find(standIn);
  return next && standIn(next);
};

type UpAndDown = Pick<Moves, "ArrowUp" | "ArrowDown">;
const upAndDown = (go: (step: 1 | -1, now: Now) => Next): UpAndDown => ({
  ArrowUp: (now) => go(-1, now),
  ArrowDown: (now) => go(1, now),
});
const throughPage = upAndDown((step, now) => beside(stops(), step, now && (groupOf(now) ?? now)));
const nowhere = (): Next => undefined;
// The section's own tabs; the ones inside a screen are options of what it shows.
const sectionTab = (): Next => home(all(`${group} [role=tab]`).filter(isUsable));
const toTabs = (): Next => sectionTab() ?? menuHome();
const intoTabs = (): Next => sectionTab() ?? beside(stops(group), 1);

const moves: Record<Zone | "none", Moves> = {
  menu: {
    ...upAndDown((step, now) => beside(menuItems(), step, now)),
    ArrowLeft: nowhere,
    ArrowRight: () => intoTabs() ?? beside(rows(), 1),
  },
  tabs: {
    ...throughPage,
    ArrowLeft: (now) =>
      beside(tabsAround(now), -1, now) ?? (now?.matches("[role=tab]") ? menuHome() : toTabs()),
    ArrowRight: (now) => beside(tabsAround(now), 1, now),
  },
  rows: { ...throughPage, ArrowLeft: menuHome, ArrowRight: menuHome },
  // From a search box, straight to what it found.
  none: {
    ...upAndDown((step) => beside(rows(), step) ?? beside(stops(), step)),
    ArrowLeft: toTabs,
    ArrowRight: () => intoTabs() ?? menuHome(),
  },
};

const zoneOf = (element: Element): Zone => {
  if (isInMenu(element)) return "menu";
  return groupOf(element) ? "tabs" : "rows";
};
const zoneItems = { menu: menuItems, tabs: tabsAround, rows: () => rows().filter(isUsable) };

// What the arrows walk where this one is: its section, its tabs, its rows or its window.
export const itemsAround = (element: HTMLElement): HTMLElement[] => {
  const layer = openLayer();
  return layer ? marksIn(layer) : zoneItems[zoneOf(element)](element);
};

const inLayer = (layer: Element, key: ArrowKey, now: Now): Next => {
  if (/Left|Right/.test(key)) return undefined;
  return beside(allMarksIn(layer), key === "ArrowDown" ? 1 : -1, now);
};

// Out of a board: from its first column to the menu, as from any row; from the top of any, to the tabs above it.
const outOfColumns: Partial<Record<ArrowKey, (now: HTMLElement) => Next>> = {
  ArrowLeft: menuHome,
  ArrowUp: (now) =>
    beside(
      stops().filter((stop) => stop === now || stop.matches(group)),
      -1,
      now,
    ),
};
const besideColumns = (now: HTMLElement, key: ArrowKey): Next =>
  nextInColumns(now, key) ?? (openLayer() ? undefined : outOfColumns[key]?.(now));

// Where the arrow takes the mark from what is marked now; undefined: it stays where it is.
export const nextMark = (key: ArrowKey, now: Now): Next => {
  const inColumns = nowInColumns(now);
  if (inColumns) return besideColumns(inColumns, key);
  const layer = openLayer();
  if (layer) return inLayer(layer, key, now);
  return moves[now ? zoneOf(now) : "none"][key](now);
};

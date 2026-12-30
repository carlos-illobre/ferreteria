// RF-TE-05: where each arrow takes the mark, by what is seen on the screen: ← and → along the line it is in, ↑ and ↓ to the
// next line. Lines are taken in the order of the page, so every control has its way to it.
import { search } from "./boxes";
import { home } from "./marks";
import {
  type ArrowKey,
  isAt,
  isBeside,
  isForward,
  isInLine,
  isSideways,
  nearestAcross,
  thatWay,
} from "./places";
import { isUsable } from "./layers";
import * as at from "./stops";

type Next = HTMLElement | undefined;

const isUnderOrOver = (one: Element, other: Element): boolean =>
  isInLine(one, other, "ArrowUp") || isInLine(one, other, "ArrowDown");

const neighbor = (some: HTMLElement[], now: HTMLElement, key: ArrowKey): Next =>
  some[some.indexOf(now) + (isForward(key) ? 1 : -1)];

const inOtherLine = (members: HTMLElement[], now: HTMLElement, key: ArrowKey): Next => {
  const beside = neighbor(members, now, key);
  return beside && !isUnderOrOver(now, beside) ? beside : undefined;
};
// Within its group; past the end of one of its lines, the next one.
const inGroup = (now: HTMLElement, key: ArrowKey): Next => {
  const group = at.groupOf(now);
  if (!group) return undefined;
  const members = at.membersOf(group);
  const near = thatWay(members, now, key).find((one) => isInLine(now, one, key));
  return near ?? (isSideways(key) ? inOtherLine(members, now, key) : undefined);
};
// A row and its buttons, one after the other.
const inRow = (now: HTMLElement, key: ArrowKey): Next => {
  const own = at.rowAround(now) ?? now;
  return isSideways(key) && at.isRow(own) ? neighbor(at.insideOf(own), now, key) : undefined;
};

// What a list has scrolled out of sight is not where it seems.
const isInSight = (element: Element): boolean => {
  const { left, right, top, bottom } = element.getBoundingClientRect();
  const seen = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
  return seen !== null && (element.contains(seen) || seen.contains(element));
};
const isHelp = (stop: Element): boolean => stop.matches("[data-help]");

// ↓ passes over a line with nothing but its «?», and ↑ stops at it. In a line, at what is nearest.
const inNextLine = (ahead: HTMLElement[], from: Element, key: ArrowKey): Next => {
  const [first] = ahead;
  if (!first) return undefined;
  // Nor is with it what a list has scrolled out of sight and only seems to be there.
  const isElse = (stop: HTMLElement | null): boolean =>
    !stop || !isBeside(first, stop) || (isInSight(first) && !isInSight(stop));
  const end = [...ahead, null].findIndex(isElse);
  const line = nearestAcross(ahead.slice(0, end), from);
  if (isForward(key) && line.every(isHelp)) return inNextLine(ahead.slice(end), from, key);
  return at.firstIn([...line.filter((stop) => !isHelp(stop)), ...line]);
};
const toLine = (ahead: HTMLElement[], from: HTMLElement, key: ArrowKey): Next => {
  const next = ahead.findIndex((stop) => !isBeside(from, stop));
  return next < 0 ? undefined : inNextLine(ahead.slice(next), from, key);
};
// Past the end of its line, what is there on the screen: another column, or the menu.
const toTheSide = (ahead: HTMLElement[], from: HTMLElement, key: ArrowKey): Next => {
  const [beside] = ahead;
  if (beside && isBeside(from, beside) && isAt(from, beside, key)) return at.standIn(beside);
  const own = at.stopOf(from);
  const inSight = at.stops().filter((stop) => stop !== own && isInSight(stop));
  return at.firstIn(thatWay(inSight, from, key));
};
const outward = (now: HTMLElement, key: ArrowKey): Next => {
  const own = at.stopOf(now);
  const from = at.rowAround(now) ?? now;
  const inOrder = at.stops().filter((stop) => at.standIn(stop) && !at.isInMenu(stop));
  if (!isForward(key)) inOrder.reverse();
  const ahead = inOrder.slice(inOrder.indexOf(own) + 1);
  return (isSideways(key) ? toTheSide : toLine)(ahead, from, key);
};

const sectionTab = (): Next => home(at.all("[data-tabs] [role=tab]").filter(isUsable));
// The section's own tabs, those inside the screen, its rows, its search box, or the first
// thing it has.
const intoPage = (): Next =>
  sectionTab() ??
  at.firstIn(at.all("[data-tabs]")) ??
  at.firstIn(at.rows()) ??
  at.firstIn(at.all(search)) ??
  at.firstIn(at.stops().filter((stop) => !stop.closest(`header, ${at.menu}`)));

// The menu is one more column, walked on its own.
const inMenu = (key: ArrowKey): Next => (key === "ArrowRight" ? intoPage() : undefined);
// From tabs inside the screen, ← goes to the section's before the menu.
const throughSection = (now: HTMLElement, next: Next): Next => {
  const isInside = next && at.isInMenu(next) && now.closest("[data-tabs] [role=radio]");
  return isInside ? (sectionTab() ?? next) : next;
};
// On a board, ↑ and ↓ stay in the column; from its top, to what is over the board.
const isCard = (element: Element): boolean => element.matches('[data-mark="columns"]');
const inColumn = (now: HTMLElement, key: ArrowKey): Next => {
  const near = thatWay(at.stops(), now, key).filter((stop) => at.standIn(stop) && !at.isInMenu(stop));
  const inLine = near.find((stop) => isInLine(now, stop, key));
  return at.firstIn(
    [inLine, isForward(key) ? undefined : near.find((stop) => !isCard(stop))].filter((stop) => !!stop),
  );
};
const inPage = (now: HTMLElement, key: ArrowKey): Next => {
  if (isCard(now) && !isSideways(key)) return inColumn(now, key);
  const next = inRow(now, key) ?? outward(now, key);
  return key === "ArrowLeft" ? throughSection(now, next) : next;
};
// ↓ from a search box, straight to what it found.
const toFound = (now: HTMLElement, key: ArrowKey): Next => {
  if (key !== "ArrowDown" || !now.matches(search)) return undefined;
  const isAfter = (one: Element): boolean =>
    Boolean(now.compareDocumentPosition(one) & Node.DOCUMENT_POSITION_FOLLOWING);
  return at.firstIn(at.rows().filter(isAfter));
};
const from = (now: HTMLElement, key: ArrowKey): Next =>
  toFound(now, key) ?? inGroup(now, key) ?? (at.isInMenu(now) ? inMenu(key) : inPage(now, key));

// With nothing marked: ← and → to the tabs or the menu; ↑ and ↓ straight to the rows, what a search box found.
const toTabs = (): Next => sectionTab() ?? at.menuHome();
const toRows = (key: ArrowKey): Next =>
  at.firstIn(isForward(key) ? at.rows() : at.rows().reverse()) ?? intoPage();
const begin = (key: ArrowKey): Next => {
  if (key === "ArrowLeft") return toTabs();
  return isSideways(key) ? intoPage() : toRows(key);
};
// Or from a card or a day of a calendar that has the cursor.
const isStart = (cursor: Element): boolean => cursor.matches("input, textarea") || at.isRow(cursor);
const fromCursor = (key: ArrowKey): Next => {
  const cursor = document.activeElement as HTMLElement;
  const isToRows = cursor.matches(search) && !isSideways(key) && at.rows().some(isUsable);
  return isStart(cursor) && !isToRows ? from(cursor, key) : undefined;
};

// Where the arrow takes the mark from what is marked now; undefined: it stays where it is.
export const nextMark = (key: ArrowKey, now: HTMLElement | null): Next =>
  now ? from(now, key) : (fromCursor(key) ?? begin(key));

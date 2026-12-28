// RF-TE-05, RF-TE-10: what is walked in two directions, by where it is drawn. A board (data-mark="columns"): ↑ and ↓ stay in
// the column, ← and → go to the nearest card of the next one. A calendar (data-mark="grid"): ↑ and ↓ change the week, ← and
// → the day, also from one week to the next.
import { topLayer } from "./layers";
import { marksIn } from "./marks";
import type { ArrowKey } from "./zones";

const flat = '[data-mark="columns"], [data-mark="grid"]';

// What is marked or, with nothing marked, what has the cursor.
export const nowInColumns = (marked: HTMLElement | null): HTMLElement | null => {
  const now = marked ?? (document.activeElement as HTMLElement);
  return now.matches(flat) ? now : null;
};

interface Middle {
  x: number;
  y: number;
}
const middleOf = (element: Element): Middle => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
};

const nearest = (items: HTMLElement[], farOf: (item: HTMLElement) => number): HTMLElement | undefined =>
  items.reduce<HTMLElement | undefined>(
    (best, item) => (best && farOf(best) <= farOf(item) ? best : item),
    undefined,
  );

const isInColumnOf = (one: Element, other: Element): boolean =>
  Math.abs(middleOf(one).x - middleOf(other).x) < one.getBoundingClientRect().width / 2;

const upOrDown = (items: HTMLElement[], now: HTMLElement, way: 1 | -1): HTMLElement | undefined => {
  const farOf = (item: HTMLElement): number => (middleOf(item).y - middleOf(now).y) * way;
  return nearest(
    items.filter((item) => isInColumnOf(now, item) && farOf(item) > 0),
    farOf,
  );
};

const nextColumn = (items: HTMLElement[], now: HTMLElement, way: 1 | -1): HTMLElement | undefined => {
  const farOf = (item: HTMLElement): number => (middleOf(item).x - middleOf(now).x) * way;
  const column = nearest(
    items.filter((item) => !isInColumnOf(now, item) && farOf(item) > 0),
    farOf,
  );
  return nearest(
    items.filter((item) => column && isInColumnOf(column, item)),
    (item) => Math.abs(middleOf(item).y - middleOf(now).y),
  );
};

// Where the arrow takes the mark from there; undefined: nowhere, it is the edge.
export const nextInColumns = (now: HTMLElement, key: ArrowKey): HTMLElement | undefined => {
  const items = marksIn(topLayer()).filter((item) => item.dataset["mark"] === now.dataset["mark"]);
  const way = /Down|Right/.test(key) ? 1 : -1;
  if (/Up|Down/.test(key)) return upOrDown(items, now, way);
  return now.dataset["mark"] === "grid" ? items[items.indexOf(now) + way] : nextColumn(items, now, way);
};

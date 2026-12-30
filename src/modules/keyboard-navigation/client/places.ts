// RF-TE-05: moving by what is seen on screen: of all these, the one an arrow goes to from there.
export type ArrowKey = "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight";

export const isSideways = (key: ArrowKey): boolean => /Left|Right/.test(key);
export const isForward = (key: ArrowKey): boolean => /Down|Right/.test(key);

// Along the arrow, and across it.
type Span = [start: number, end: number];
const spansOf = (element: Element, key: ArrowKey): [Span, Span] => {
  const { left, right, top, bottom } = element.getBoundingClientRect();
  const [across, down]: [Span, Span] = [
    [left, right],
    [top, bottom],
  ];
  return isSideways(key) ? [across, down] : [down, across];
};
const middle = ([start, end]: Span): number => (start + end) / 2;
const gap = (one: Span, other: Span): number => Math.max(one[0] - other[1], other[0] - one[1]);

const slack = 8;
// How far it is that way; what is aside counts three times. Infinity: it is not that way.
const farOf = (from: Element, to: Element, key: ArrowKey): number => {
  const [a, aAcross] = spansOf(from, key);
  const [b, bAcross] = spansOf(to, key);
  // Past its edge, but for a little.
  const isPast = isForward(key) ? b[0] > a[1] - slack : b[1] < a[0] + slack;
  if (!isPast) return Infinity;
  // Two as far, by little: the one nearest to its middle.
  const off = Math.abs(middle(aAcross) - middle(bAcross)) / 100;
  return Math.max(gap(a, b), 0) + 3 * Math.max(gap(aAcross, bAcross), 0) + off;
};

export const isInLine = (from: Element, to: Element, key: ArrowKey): boolean =>
  farOf(from, to, key) < Infinity && gap(spansOf(from, key)[1], spansOf(to, key)[1]) < 0;

// Nearest first.
export const thatWay = <T extends Element>(items: T[], from: Element, key: ArrowKey): T[] =>
  items
    .map((item) => ({ item, far: farOf(from, item, key) }))
    .filter(({ far }) => far < Infinity)
    .sort((one, other) => one.far - other.far)
    .map(({ item }) => item);

// In the same line of the page: the middle of one is within the other; not what is inside it.
export const isBeside = (one: Element, other: Element): boolean => {
  if (one !== other && (one.contains(other) || other.contains(one))) return false;
  const [a] = spansOf(one, "ArrowUp");
  const [b] = spansOf(other, "ArrowUp");
  return Math.abs(middle(a) - middle(b)) <= Math.max(a[1] - a[0], b[1] - b[0]) / 2;
};
export const isAt = (from: Element, to: Element, key: ArrowKey): boolean =>
  isForward(key) === middle(spansOf(to, key)[0]) > middle(spansOf(from, key)[0]);

export const nearestAcross = <T extends Element>(items: T[], from: Element): T[] => {
  const xOf = (element: Element): number => middle(spansOf(element, "ArrowLeft")[0]);
  const farFrom = (item: T): number => Math.abs(xOf(item) - xOf(from));
  return [...items].sort((one, other) => farFrom(one) - farFrom(other));
};

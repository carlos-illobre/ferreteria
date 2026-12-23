// The items of a list glide from where they were when the view changes.
import { isMotionReduced } from "@modules/ui-kit/client/motion/isMotionReduced";

// What was seen of each [data-view-item] before the view changed, by its id.
export type ViewSpots = Map<string, DOMRect>;

const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";

const clipOf = (el: HTMLElement): HTMLElement | null => {
  let parent = el.parentElement;
  while (parent && parent !== document.body) {
    const style = getComputedStyle(parent);
    if (style.overflowX !== "visible" || style.overflowY !== "visible") return parent;
    parent = parent.parentElement;
  }
  return null;
};

const overlaps = (r: DOMRect, box: DOMRect): boolean =>
  r.bottom > box.top && r.top < box.bottom && r.right > box.left + 2 && r.left < box.right - 2;

// Its rectangle when it can be seen: not hidden, inside the window and inside what scrolls it.
const seenRect = (el: HTMLElement): DOMRect | null => {
  const r = el.getBoundingClientRect();
  if (!r.width || !overlaps(r, new DOMRect(0, 0, innerWidth, innerHeight))) return null;
  const clip = clipOf(el);
  return !clip || overlaps(r, clip.getBoundingClientRect()) ? r : null;
};

const items = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>("[data-view-item]")];

// Found by its data-view-item, so every item has an id.
const idOf = (el: HTMLElement): string => String(el.dataset["viewItem"]);

export const captureViewItems = (): ViewSpots => {
  const spots: ViewSpots = new Map();
  items().forEach((el) => {
    const r = seenRect(el);
    if (r) spots.set(idOf(el), r);
  });
  return spots;
};

const box = (r: DOMRect): Keyframe => ({
  left: `${r.left}px`,
  top: `${r.top}px`,
  width: `${r.width}px`,
  height: `${r.height}px`,
});

const FLOAT = {
  position: "fixed",
  zIndex: "40",
  margin: "0",
  pointerEvents: "none",
  boxSizing: "border-box",
  overflow: "hidden",
};

// To the board: a copy of each card flies from its row to its place in its column.
const flyIn = (card: HTMLElement, from: DOMRect, order: number): void => {
  const to = card.getBoundingClientRect();
  const copy = card.cloneNode(true) as HTMLElement;
  copy.removeAttribute("data-view-item");
  copy.removeAttribute("data-card");
  Object.assign(copy.style, FLOAT, box(from), { animation: "none" });
  document.body.appendChild(copy);
  Object.assign(card.style, { visibility: "hidden", animation: "none" });
  const radius = getComputedStyle(card).borderRadius;
  const frames = [
    { ...box(from), opacity: 0.4, borderRadius: "6px" },
    { ...box(to), opacity: 1, borderRadius: radius },
  ];
  const flight = copy.animate(frames, {
    duration: 520,
    delay: Math.min(order, 8) * 30,
    easing: EASE,
    fill: "backwards",
  });
  const done = (): void => {
    copy.remove();
    Object.assign(card.style, { visibility: "", animation: "" });
  };
  flight.onfinish = done;
  flight.oncancel = done;
};

// Back to the list: each row grows from the card it was.
const growFrom = (row: HTMLElement, from: DOMRect): void => {
  const to = row.getBoundingClientRect();
  const move = `translate(${from.left - to.left}px, ${from.top - to.top}px)`;
  const scale = `scale(${from.width / to.width}, ${from.height / to.height})`;
  row.animate(
    [
      { transform: `${move} ${scale}`, transformOrigin: "0 0", opacity: 0.5 },
      { transform: "none", transformOrigin: "0 0", opacity: 1 },
    ],
    { duration: 460, easing: EASE },
  );
};

// After the view changed: what comes in fades up ([data-view-pane]) and each item seen in both views
// goes from where it was to where it is (FLIP with the Web Animations API, no View Transitions).
export const playViewSwap = (before: ViewSpots, isToBoard: boolean): void => {
  if (isMotionReduced()) return;
  document.querySelectorAll("[data-view-pane]").forEach((pane) => {
    pane.animate(
      [
        { opacity: 0, transform: "translateY(6px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 260, easing: EASE },
    );
  });
  items()
    .filter((el) => before.has(idOf(el)) && seenRect(el))
    .forEach((el, order) => {
      const from = before.get(idOf(el)) as DOMRect;
      if (isToBoard) flyIn(el, from, order);
      else growFrom(el, from);
    });
};

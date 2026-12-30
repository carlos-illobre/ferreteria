// RF-TE-05, RF-TE-11: draws the mark, a fixed frame over what is marked (mark.css), one in each window, so what was
// marked behind a menu still shows. It glides from one place to the next and follows what is marked when the page
// scrolls, changes or moves.
import { isBox } from "./boxes";
import { layerOf } from "./layers";
import { placeBox } from "./markFrame";
import { allMarked } from "./marks";
import { watchPage } from "./watchPage";

// Over its window, under the ones opened later.
const newBox = (layer: Element): HTMLElement => {
  const box = document.createElement("div");
  const height = Number(getComputedStyle(layer).zIndex);
  if (height) box.style.zIndex = String(height + 1);
  document.body.append(box);
  return box;
};

// A box with its icon or its «−» and «+» in one border ([data-field]) is seen as one thing.
const drawnOf = (element: Element): Element =>
  isBox(element) ? (element.closest("[data-field]") ?? element) : element;

const pageChanges = ["scroll", "resize", "transitionend", "animationend"];

// Returns how to stop drawing.
export const drawMarks = (): (() => void) => {
  const boxes = new Map<Element, HTMLElement>();
  const boxOf = (layer: Element): HTMLElement => {
    const box = boxes.get(layer) ?? newBox(layer);
    boxes.set(layer, box);
    return box;
  };
  const drop = (layer: Element): void => {
    boxes.get(layer)?.remove();
    boxes.delete(layer);
  };
  const draw = (): void => {
    const shown = new Map(allMarked().map((element) => [layerOf(element), element]));
    for (const [layer, element] of shown) placeBox(boxOf(layer), drawnOf(element));
    for (const layer of [...boxes.keys()]) if (!shown.has(layer)) drop(layer);
  };
  const drawing = new AbortController();
  const { signal } = drawing;
  // With nothing marked there is nothing to follow; and however much changes, once in each frame.
  let frame = 0;
  const follow = (): void => {
    if (boxes.size === 0 || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      draw();
    });
  };
  document.addEventListener("keyboard:mark", draw, { signal });
  for (const change of pageChanges)
    addEventListener(change, follow, { signal, capture: true, passive: true });
  // A box that comes or goes is a change of the page too: drawing again places the same ones, and it ends there. A class
  // may move or grow what is marked, with no animation whose end to wait for; placing a box changes only its style.
  const stopWatching = watchPage(follow, ["class"]);
  return () => {
    drawing.abort();
    cancelAnimationFrame(frame);
    stopWatching();
    for (const layer of [...boxes.keys()]) drop(layer);
  };
};

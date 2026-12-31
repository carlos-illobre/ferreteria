// RF-TE-08: Tab goes from box to box, in the order of the page, and after the last one to the main button; then round
// again. In what has no box it is the browser's, but never out of the window on top (tabInside.ts).
import { enterBox, hasOwnKeys, isBox, ownArrows } from "./boxes";
import { isUsable, layerOf, topLayer } from "./layers";
import { marked, unmark } from "./marks";
import { keepTabInside } from "./tabInside";

export interface TabBoxes {
  onTab: (event: KeyboardEvent) => void;
  stop: () => void;
}

// One that is only read is not written in; of a quantity, its arrows change it.
const isReadOnly = (box: HTMLElement): boolean => box.matches("[readonly]") && !box.closest("[data-steps]");
const isStop = (box: HTMLElement): boolean =>
  isBox(box) && isUsable(box) && box.tabIndex >= 0 && !hasOwnKeys(box) && !isReadOnly(box);
const boxesIn = (layer: Element): HTMLElement[] =>
  [...layer.querySelectorAll<HTMLElement>(`input, ${ownArrows}`)].filter(isStop);

const isAfter = (one: Element, other: Element): boolean =>
  Boolean(one.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING);

const inRound = (stops: HTMLElement[], from: Element | undefined, isBack: boolean): HTMLElement | undefined =>
  stops[(stops.indexOf(from as HTMLElement) + (isBack ? -1 : 1) + stops.length) % stops.length];
// From what is no stop, by where it is among the boxes.
const byPlace = (boxes: HTMLElement[], from: Element, isBack: boolean): HTMLElement | undefined =>
  isBack ? boxes.findLast((box) => isAfter(box, from)) : boxes.find((box) => isAfter(from, box));

interface Round {
  boxes: HTMLElement[];
  main: HTMLElement | undefined;
}
const nextOf = ({ boxes, main }: Round, from: Element, isBack: boolean): HTMLElement | undefined => {
  const stops = main ? [...boxes, main] : boxes;
  if (stops.some((stop) => stop === from)) return inRound(stops, from, isBack);
  return byPlace(boxes, from, isBack) ?? inRound(stops, boxes.at(isBack ? 0 : -1), isBack);
};
// Only marked: Tab goes into it.
const isAhead = (box: HTMLElement | null, isBack: boolean): box is HTMLElement =>
  !isBack && box !== null && isStop(box) && box !== document.activeElement;
const goOn = (round: Round, isBack: boolean): HTMLElement | undefined => {
  const now = marked();
  return isAhead(now, isBack) ? now : nextOf(round, now ?? (document.activeElement as Element), isBack);
};

const enter = (next: HTMLElement): void => {
  unmark();
  if (isBox(next)) enterBox(next);
  else next.focus();
};

const isTab = ({ key, ctrlKey, altKey, metaKey }: KeyboardEvent): boolean =>
  key === "Tab" && !(ctrlKey || altKey || metaKey);

// Off, saying why, the arrows reach it; Tab goes only to what can be pressed.
const canPress = (button: HTMLElement): boolean =>
  isUsable(button) && button.getAttribute("aria-disabled") !== "true";

// mainButton: a selector of the main buttons.
export const createTabBoxes = (mainButton: string): TabBoxes => {
  // The windows where something was written.
  const written = new WeakSet<Element>();
  const onInput = ({ target }: Event): void => void written.add(layerOf(target as Element));
  addEventListener("input", onInput, true);
  // One that charges, deletes or takes away ([data-danger]) waits until something is written there: Tab and Enter, pressed
  // as the window opens, do nothing.
  const mainOf = (layer: Element): HTMLElement | undefined =>
    [...layer.querySelectorAll<HTMLElement>(mainButton)].find(
      (button) => canPress(button) && (written.has(layer) || !button.matches("[data-danger]")),
    );
  return {
    onTab: (event) => {
      if (!isTab(event)) return;
      const layer = topLayer();
      const boxes = boxesIn(layer);
      const next = boxes.length ? goOn({ boxes, main: mainOf(layer) }, event.shiftKey) : undefined;
      if (!next) return keepTabInside(event);
      event.preventDefault();
      enter(next);
    },
    stop: () => removeEventListener("input", onInput, true),
  };
};

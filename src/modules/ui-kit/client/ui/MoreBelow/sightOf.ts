// What a box that scrolls has at its bottom edge, measured from its top left corner: for the hint of «more below».
import type { HintBox, HintSight } from "./hintFor";
import { lastOf } from "./lastOf";

// data-row: a row of a list, where the arrow may go; its own buttons are controls.
const PRESSED = ["a[href]", "button", "input", "select", "textarea", "summary", "label", "[role=button]"]
  .map((one) => `${one}:not([data-row], [role=option], [role=menuitem])`)
  .join();

export const sightOf = (box: HTMLElement): HintSight => {
  const own = box.getBoundingClientRect();
  // While a card or a window grows into place, everything in it is drawn smaller.
  const scale = own.height / box.offsetHeight || 1;
  const [left, top] = [own.left + box.clientLeft * scale, own.top + box.clientTop * scale];
  const placeOf = (one: Element): HintBox => {
    const at = one.getBoundingClientRect();
    return {
      left: (at.left - left) / scale,
      right: (at.right - left) / scale,
      top: (at.top - top) / scale,
      bottom: (at.bottom - top) / scale,
    };
  };
  const last = lastOf(box);
  return {
    width: box.clientWidth,
    height: box.clientHeight,
    below: last ? placeOf(last).bottom - box.clientHeight : 0,
    controls: [...box.querySelectorAll(PRESSED)].map(placeOf).filter((one) => one.right > one.left),
  };
};

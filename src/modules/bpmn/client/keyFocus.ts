// RF-PN-18: where the keys' focus goes. Tab goes to the element after the focused one in tabOrder (Shift+Tab, before),
// and from the canvas itself to the first; past either end, nowhere, so the browser moves on. After a delete it goes
// to the next element left, or else the one before. The element it reaches is brought into the screen and, in the
// editor, chosen, so the next key acts on it.
import type { BpmnModel, Bounds } from "../shared/types";
import type { CanvasState } from "./canvasState";
import { chosenBox } from "./chosenBox";
import { revealBox } from "./revealBox";
import { tabOrder } from "./tabOrder";
import type { ScreenSize } from "./viewport";

const tabFrom = (model: BpmnModel, focused: string | null, isBack: boolean): string | null => {
  const order = tabOrder(model);
  const at = focused === null ? -1 : order.indexOf(focused);
  return order[isBack ? at - 1 : at + 1] ?? null;
};

const afterRemove = (before: BpmnModel, after: BpmnModel, gone: string): string | null => {
  const left = new Set(tabOrder(after));
  const order = tabOrder(before);
  const at = order.indexOf(gone);
  return [...order.slice(at + 1), ...order.slice(0, at).reverse()].find((id) => left.has(id)) ?? null;
};

// The focused element, if the model still has it (after undo or redo).
const kept = (model: BpmnModel, focused: string | null): string | null =>
  focused !== null && tabOrder(model).includes(focused) ? focused : null;

// id, an element of the model, is reached: brought into the screen and, in the editor, added to what is chosen if it is not in it.
const on = (state: CanvasState, id: string, now: { screen: ScreenSize; isEdit: boolean }): CanvasState => {
  const box = chosenBox(state.steps.present, id) as Bounds;
  const view = revealBox(state.view, box, now.screen);
  const isIn = !now.isEdit || state.selected.includes(id);
  return { ...state, view, selected: isIn ? state.selected : [id] };
};

export const keyFocus = { tabFrom, afterRemove, kept, on };

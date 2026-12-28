// CU-12
// The server suggests no product already in an order: taking one is saving the order with it.
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { SuggestedProduct } from "@shared/orders/types";
import { addedSuggested } from "./addedSuggested";
import type { ShownOrder } from "./createOrder";
import { keepLines } from "./keepOrder";
import { suggestedLine } from "./suggestedLine";

export interface SuggestionActions {
  // RF-IN-07: one suggested product, with the quantity it is missing.
  addSuggested: (product: SuggestedProduct) => void;
  // «Sumar todos», with «Deshacer».
  addAllSuggested: () => void;
}

export const suggestionActions = (store: ShownOrder): SuggestionActions => ({
  addSuggested: (product) => {
    store.latestId.value = null;
    store.suggestions.value = store.suggestions.value.filter((each) => each !== product);
    keepLines(store, [...store.order.value.lines, suggestedLine(product)]);
  },
  addAllSuggested: () => {
    const before = { lines: store.order.value.lines, suggestions: store.suggestions.value };
    store.latestId.value = null;
    store.suggestions.value = [];
    keepLines(store, [...before.lines, ...before.suggestions.map(suggestedLine)]);
    showToast({
      text: addedSuggested(before.suggestions.length),
      isOk: true,
      onUndo: () => {
        store.suggestions.value = before.suggestions;
        keepLines(store, before.lines);
      },
    });
  },
});

import { showToast } from "@lib/ui/index";
import type { SuggestedProduct } from "@shared/orders/types";
import { saveSuggestionTaken } from "./api";
import type { OrderStore } from "./createOrder";
import { keepLines } from "./keepOrder";
import { suggestedLine } from "./suggestedLine";

export interface SuggestionActions {
  // RF-IN-07: one suggested product, with the quantity it is missing.
  addSuggested: (product: SuggestedProduct) => void;
  // «Sumar todos», with «Deshacer».
  addAllSuggested: () => void;
}

const take = (store: OrderStore, products: SuggestedProduct[], isTaken: boolean): void =>
  products.forEach(({ name }) => saveSuggestionTaken(store.order.value.supplier, name, isTaken));

export const suggestionActions = (store: OrderStore): SuggestionActions => ({
  addSuggested: (product) => {
    take(store, [product], true);
    store.suggestions.value = store.suggestions.value.filter((each) => each !== product);
    keepLines(store, [...store.order.value.lines, suggestedLine(product)]);
  },
  addAllSuggested: () => {
    const before = { lines: store.order.value.lines, suggestions: store.suggestions.value };
    take(store, before.suggestions, true);
    store.suggestions.value = [];
    keepLines(store, [...before.lines, ...before.suggestions.map(suggestedLine)]);
    showToast({
      text: `Se sumaron ${before.suggestions.length} sugeridos`,
      isOk: true,
      onUndo: () => {
        take(store, before.suggestions, false);
        store.suggestions.value = before.suggestions;
        keepLines(store, before.lines);
      },
    });
  },
});

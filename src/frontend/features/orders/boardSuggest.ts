import { showToast, type BoardMoveResult } from "@lib/ui/index";
import { insertAt } from "@shared/arrays/insertAt";
import type { Order, SupplierSuggestions } from "@shared/orders/types";
import { deleteOrder, saveNewOrder, saveOrder, saveSuggestionTaken } from "./api";
import type { Orders } from "./createOrders";
import { replaceOrder } from "./ordersActions";
import { suggestedLine } from "./suggestedLine";

const take = ({ supplier, products }: SupplierSuggestions, isTaken: boolean): void =>
  products.forEach(({ name }) => saveSuggestionTaken(supplier, name, isTaken));

const withSuggested = (order: Order, group: SupplierSuggestions): Order => ({
  ...order,
  lines: [...order.lines, ...group.products.map(suggestedLine)],
});

// Out of «Para pedir»; «Deshacer» puts it back where it was. Returns the undo.
const takeGroup = (orders: Orders, group: SupplierSuggestions): (() => void) => {
  const at = orders.suggestions.value.indexOf(group);
  take(group, true);
  orders.suggestions.value = orders.suggestions.value.filter((each) => each !== group);
  return () => {
    take(group, false);
    orders.suggestions.value = insertAt(orders.suggestions.value, at, group);
  };
};

const intoDraft = (orders: Orders, group: SupplierSuggestions, draft: Order): BoardMoveResult => {
  const putBack = takeGroup(orders, group);
  replaceOrder(orders, withSuggested(draft, group));
  showToast({
    text: `Se sumaron ${group.products.length} sugeridos al borrador ${draft.id}`,
    isOk: true,
    onUndo: () => {
      replaceOrder(orders, draft);
      putBack();
    },
  });
  return { into: draft.id };
};

const newDraft = async (orders: Orders, group: SupplierSuggestions): Promise<BoardMoveResult> => {
  const made = withSuggested(await saveNewOrder(group.supplier), group);
  void saveOrder(made);
  const putBack = takeGroup(orders, group);
  orders.orders.value = [made, ...orders.orders.value];
  showToast({
    text: `Se armó el borrador ${made.id} de ${group.supplier}`,
    isOk: true,
    onUndo: () => {
      void deleteOrder(made.id);
      orders.orders.value = orders.orders.value.filter((each) => each.id !== made.id);
      putBack();
    },
  });
  return { as: made.id };
};

// «Para pedir» → «Borrador»: the products go into the supplier's draft, or start one (CU-12: one draft
// per supplier); with «Deshacer» (docs/ux/maqueta orders.html move()).
export const moveSuggested = (
  orders: Orders,
  group: SupplierSuggestions,
): BoardMoveResult | Promise<BoardMoveResult> => {
  const draft = orders.orders.value.find(
    (each) => each.status === "draft" && each.supplier === group.supplier,
  );
  return draft ? intoDraft(orders, group, draft) : newDraft(orders, group);
};

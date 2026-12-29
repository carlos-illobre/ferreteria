// CU-12 RF-IN-07: a supplier's suggestions taken from «Para pedir» to its draft.
import type { BoardMoveResult } from "@modules/ui-kit/client/ui/index";
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { insertAt } from "@shared/arrays/insertAt";
import type { Order, SupplierSuggestions } from "@shared/orders/types";
import { addedSuggested } from "./addedSuggested";
import { deleteOrder, saveNewOrder } from "./api";
import type { Orders } from "./createOrders";
import { orderSaveTexts } from "./orderSaveTexts";
import { replaceOrder } from "./ordersActions";
import { saveChange } from "./saveChange";
import { suggestedLine } from "./suggestedLine";

const withSuggested = (order: Order, group: SupplierSuggestions): Order => ({
  ...order,
  lines: [...order.lines, ...group.products.map(suggestedLine)],
});

// Out of «Para pedir» (the server suggests no product already in an order); «Deshacer» puts it back where it
// was. Returns the undo.
const takeGroup = (orders: Orders, group: SupplierSuggestions): (() => void) => {
  const at = orders.suggestions.value.indexOf(group);
  orders.suggestions.value = orders.suggestions.value.filter((each) => each !== group);
  return () => (orders.suggestions.value = insertAt(orders.suggestions.value, at, group));
};

const intoDraft = (orders: Orders, group: SupplierSuggestions, draft: Order): BoardMoveResult => {
  const putBack = takeGroup(orders, group);
  replaceOrder(orders, withSuggested(draft, group));
  showToast({
    text: `${addedSuggested(group.products.length)} al borrador ${draft.id}`,
    isOk: true,
    onUndo: () => {
      replaceOrder(orders, draft);
      putBack();
    },
  });
  return { into: draft.id };
};

const newDraft = async (orders: Orders, group: SupplierSuggestions): Promise<BoardMoveResult> => {
  const started = await saveNewOrder(group.supplier, crypto.randomUUID());
  const made = withSuggested(started, group);
  void saveChange(started, made);
  const putBack = takeGroup(orders, group);
  orders.orders.value = [made, ...orders.orders.value];
  showToast({
    text: `Se armó el borrador ${made.id} de ${group.supplier}`,
    isOk: true,
    onUndo: () => {
      // S5 UI-6 RF-GE-02: a draft that could not be taken away says so, with «Reintentar».
      void saveOrRetry((key) => deleteOrder(made.id, key), orderSaveTexts);
      orders.orders.value = orders.orders.value.filter((each) => each.id !== made.id);
      putBack();
    },
  });
  return { as: made.id };
};

// «Para pedir» → «Borrador»: the products go into the supplier's draft, or start one (CU-12: one draft
// per supplier); with «Deshacer».
export const moveSuggested = (
  orders: Orders,
  group: SupplierSuggestions,
): BoardMoveResult | Promise<BoardMoveResult> => {
  const draft = orders.orders.value.find(
    (each) => each.status === "draft" && each.supplier === group.supplier,
  );
  return draft ? intoDraft(orders, group, draft) : newDraft(orders, group);
};

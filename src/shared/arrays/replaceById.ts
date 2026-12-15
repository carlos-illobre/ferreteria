// A new list where the item with that id is changed: merged with a patch, or replaced by what `change`
// returns (`() => order` puts a whole new one). The others stay the same objects.
// Replaces the `list.map((x) => (x.id === id ? … : x))` of features/sales/salesActions.ts,
// sales/paperActions.ts (×2), invoices/invoicesActions.ts, count/patchProduct.ts, orders/api.ts,
// orders/ordersActions.ts, feedback/feedbackActions.ts, catalog/catalogActions.ts and sell/actions/
// productActions.ts (customers/api.ts matches by customer.id: not this one).
export const replaceById = <T extends { id: string }>(
  list: readonly T[],
  id: string,
  change: Partial<T> | ((item: T) => T),
): T[] =>
  list.map((item) => {
    if (item.id !== id) return item;
    return typeof change === "function" ? change(item) : { ...item, ...change };
  });

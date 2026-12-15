// A new list with the item put back at that place (an undone removal returns to where it was).
// Replaces features/admin/accessActions.ts (slice + item + slice), features/expenses/expensesActions.ts
// and the splice of features/orders/boardSuggest.ts.
export const insertAt = <T>(list: readonly T[], index: number, item: T): T[] => [
  ...list.slice(0, index),
  item,
  ...list.slice(index),
];

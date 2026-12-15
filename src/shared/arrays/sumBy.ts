// The sum of a number taken from each item: sumBy(invoices, (x) => x.total).
// Replaces the `reduce((total, x) => total + x.…, 0)` of shared/sales/cashTotals.ts, shared/invoices/
// invoiceSummary.ts, shared/orders/orderTotals.ts (×2), features/sales/paperCheck.ts (×2), customers/
// accountText.ts, lists/components/ListsDesktop.tsx and PhoneSummary.tsx, sell/createSellStore.ts,
// app/frame/MoreButton.tsx, and the board column totals (now domain/BoardTotals/withColumnTotals).
export const sumBy = <T>(items: readonly T[], amountOf: (item: T) => number): number =>
  items.reduce((total, item) => total + amountOf(item), 0);

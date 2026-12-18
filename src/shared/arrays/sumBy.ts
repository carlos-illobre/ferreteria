// The sum of a number taken from each item: sumBy(invoices, (x) => x.total).
export const sumBy = <T>(items: readonly T[], amountOf: (item: T) => number): number =>
  items.reduce((total, item) => total + amountOf(item), 0);

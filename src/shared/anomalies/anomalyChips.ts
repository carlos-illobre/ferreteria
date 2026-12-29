// The chips Anomalías filters by (RF-AN-01, RF-AN-03, RF-AN-04): a price, a sheet, the stock, a provisional product,
// the cash, an order or what was sold without internet; and the kinds of other permissions: security, the backups and the app's errors. In the
// order the screen shows them.
export const anomalyChips = [
  "price",
  "parser",
  "count",
  "provisional",
  "cash",
  "order",
  "offline",
  "security",
  "backup",
  "error",
] as const;

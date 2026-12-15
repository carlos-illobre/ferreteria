import type { CostRow, RecurringRow } from "./api";

// What the board shows: the recurring costs still to confirm and the ones already paid.
export type BoardCost = CostRow | RecurringRow;
export type CostColumn = "rec" | "paid";

export const isPaid = (cost: BoardCost): cost is CostRow => "paidOn" in cost;

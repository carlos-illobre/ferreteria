// CU-10 RF-VE-09 RF-VE-13: how a day's cash register is: not opened, open, closed by itself and still to count, or closed by whoever
// counted it.
import type { SalesDay } from "@shared/sales/types";

export type CashState = "unopened" | "open" | "uncounted" | "closed";

export const cashState = ({
  opening,
  close,
  uncounted,
}: Pick<SalesDay, "opening" | "close" | "uncounted">): CashState => {
  if (close) return "closed";
  if (uncounted) return "uncounted";
  return opening ? "open" : "unopened";
};

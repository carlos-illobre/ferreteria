// Tests only: the reason window over the sample purchase on account, as its tests look at it (RF-VE-08).
import { vi } from "vitest";
import type { AccountPaid, DaySale } from "@shared/sales/types";
import type { Picked, ReasonKind } from "./createSales";
import type { SalesStore } from "./SalesContext";
import { inScreen } from "./salesTestStore";
import { useReason, type Reason } from "./useReason";

export const saleOf = (store: SalesStore): DaySale =>
  store.day.value.sales.find(({ id }) => id === "v8") as DaySale;
export const drawn = async (): Promise<void> => {
  await vi.advanceTimersByTimeAsync(0);
};
export const opened = async (store: SalesStore, kind: ReasonKind, picked?: Picked): Promise<() => Reason> => {
  const renders: Reason[] = [];
  inScreen(store, () => renders[renders.push(useReason(kind, saleOf(store), picked)) - 1] as Reason);
  await drawn();
  return () => renders.at(-1) as Reason;
};
// The cable counts $ 3.200 a metre, the glue $ 7.000 each.
export const paidBy = (...payments: [method: "cash" | "mp" | "transfer", amount: number][]): AccountPaid => ({
  payments: payments.map(([method, amount], index) => ({ paymentId: `p${index}`, method, amount })),
  worth: { "v8-0": 3200, "v8-1": 7000 },
});

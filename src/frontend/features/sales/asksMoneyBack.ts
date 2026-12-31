// RF-VE-08 (#483): voiding a sale of the notebook on a later day asks whether its money was given back: it may have been loaded by mistake,
// and then no money moves. Not one on account (its window says what is given back), nor one with nothing left to give back.
import type { DaySale } from "@shared/sales/types";
import type { ReasonKind } from "./createSales";

export const asksMoneyBack = (
  kind: ReasonKind,
  { time, paymentMethod, total, returned }: DaySale,
  isToday: boolean,
): boolean => kind === "void" && time === null && paymentMethod !== "account" && total > returned && !isToday;

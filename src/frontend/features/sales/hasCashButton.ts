// CU-10 RF-VE-09 RF-US-22: whether the day shows the cash register's button: opening and closing it ask for «Caja»;
// how it was closed, anyone who sees the sales.
import { canDo } from "@domain/Access/canDo";
import type { SalesDay } from "@shared/sales/types";

export const hasCashButton = (day: SalesDay): boolean => Boolean(day.close) || canDo("cash.manage");

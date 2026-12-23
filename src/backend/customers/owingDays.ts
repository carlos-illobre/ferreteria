// CU-14, RF-CC-06: how many days a customer who owes has gone without paying: since its last payment, or since the
// oldest purchase it still owes if that came later. null while it owes nothing.
import { daysBetween } from "@modules/es-ar/shared/daysBetween";
import type { PaymentOf } from "./accountPayments";
import type { OpenSale } from "@backend/app/openSales";

export interface OwingFacts {
  // Oldest first.
  sales: OpenSale[];
  // Newest first.
  payments: PaymentOf[];
  today: string;
}

export const owingDays = ({ sales, payments, today }: OwingFacts): number | null => {
  const oldest = sales[0]?.day;
  if (oldest === undefined) return null;
  const since = [oldest, payments[0]?.day ?? oldest].sort().at(-1) as string;
  return daysBetween(since, today);
};

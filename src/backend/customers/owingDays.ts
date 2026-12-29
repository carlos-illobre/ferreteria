// CU-14, RF-CC-06: how many days a customer who owes has gone without paying: since its last payment, or since the
// oldest purchase it still owes if that came later. null while it owes nothing.
import { daysBetween } from "@modules/es-ar/shared/daysBetween";

export interface OwingFacts {
  // The day of the oldest purchase it still owes.
  oldest: string | undefined;
  lastPaid: string | undefined;
  today: string;
}

export const owingDays = ({ oldest, lastPaid, today }: OwingFacts): number | null => {
  if (oldest === undefined) return null;
  const since = [oldest, lastPaid ?? oldest].sort().at(-1) as string;
  return daysBetween(since, today);
};

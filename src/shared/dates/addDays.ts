// An ISO day moved some days forward or back.
import { dateOf } from "./dateOf";
import { isoOf } from "./isoOf";

// «2026-12-11», 3 → «2026-12-14»; negative days go back. Replaces features/sales/daysBefore.ts
// (daysBefore(day, n) is addDays(day, -n)).
export const addDays = (iso: string, days: number): string => {
  const date = dateOf(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return isoOf(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
};

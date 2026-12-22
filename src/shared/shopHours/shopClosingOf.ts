// ADR-0048 §6: when the shop closes on a day of Argentina («2026-12-14»), for the closing copy that runs every day.
// A day it does not open takes the latest closing of the hours; with no day open, null (the copy then uses
// securityLimits.backupClosingFallbackTime).
import type { ShopHours } from "./shopHours";
import { shopTime } from "./shopTime";

export const shopClosingOf = (hours: ShopHours, day: string): Date | null => {
  const closings = hours.flatMap((opening) => (opening ? [opening.closes] : []));
  if (closings.length === 0) return null;
  const minute = hours[shopTime.weekdayOf(day)]?.closes ?? Math.max(...closings);
  return shopTime.instantOf(day, minute);
};

// RF-RS-14: the years completed in a month, whatever the day (CCT 130/75 art. 33).
import type { Month } from "./monthTypes";

const monthsOf = (day: string): number => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7));

export const fullYears = (since: string, month: Month): number =>
  Math.max(0, Math.floor((monthsOf(month) - monthsOf(since)) / 12));

// RF-RS-29 RF-RS-33: the last deposit of contributions, for a receipt's month: since which day it may be, and which month it is of
// unless they say another. It is usually of the month before; late, of an older one, but never of a year ago.
import { monthsFrom } from "./monthsFrom";

export interface DepositDates {
  min: string;
  usualMonth: (day: string) => string;
}

export const depositDates = (month: string): DepositDates => {
  const yearBefore = `${Number(month.slice(0, 4)) - 1}-${month.slice(5, 7)}`;
  const oldest = String(monthsFrom(yearBefore, 2)[1]);
  // The last one first.
  const monthsFor = (day: string): string[] =>
    monthsFrom(oldest, 240)
      .filter((one) => one <= day.slice(0, 7))
      .toReversed();
  return {
    min: `${oldest}-01`,
    // Of the oldest month there is no other.
    usualMonth: (day) => String(monthsFor(day).slice(0, 2).at(-1)),
  };
};

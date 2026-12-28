// RF-RS-14: the days of a month someone worked for the business, over 30: whoever starts loses the days before, whoever
// leaves is paid up to that day, and the last day of any month closes its 30.
import type { Employment, Month } from "./monthTypes";

const lastDayOf = (month: Month): string =>
  `${month}-${new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate()}`;

const dayOf = (day: string): number => Number(day.slice(8, 10));

type Stay = Pick<Employment, "startedOn" | "leftOn">;

// The days of the month before starting, and the day paid up to.
const lostBefore = (month: Month, startedOn: string): number =>
  startedOn > `${month}-01` ? Math.min(29, dayOf(startedOn) - 1) : 0;
const paidUpTo = (month: Month, leftOn: string): number =>
  leftOn < lastDayOf(month) ? Math.min(30, dayOf(leftOn)) : 30;

export const daysWorked = (month: Month, stay: Stay): number => {
  const leftOn = stay.leftOn ?? lastDayOf(month);
  const isOut = stay.startedOn > lastDayOf(month) || leftOn < `${month}-01`;
  return isOut ? 0 : Math.max(1, paidUpTo(month, leftOn) - lostBefore(month, stay.startedOn));
};

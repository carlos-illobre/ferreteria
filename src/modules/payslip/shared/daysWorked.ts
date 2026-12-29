// RF-RS-14: the days of a month someone worked for the business, over 30: whoever starts loses the days before, whoever
// leaves is paid up to that day, and the last day of any month closes its 30.
import type { Employment, Month, MonthFacts } from "./monthTypes";

export const lastDayOf = (month: Month): string =>
  `${month}-${new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate()}`;

export const dayOf = (day: string): number => Number(day.slice(8, 10));

type Stay = Pick<Employment, "startedOn" | "leftOn">;

// The days of the month before starting, and the day paid up to.
const lostBefore = (month: Month, startedOn: string): number =>
  startedOn > `${month}-01` ? Math.min(29, dayOf(startedOn) - 1) : 0;
const paidUpTo = (month: Month, leftOn: string): number =>
  leftOn < lastDayOf(month) ? Math.min(30, dayOf(leftOn)) : 30;

// The calendar's own days between the first and the last; a whole month is 30, whatever it has.
const calendarDays = (month: Month, from: string, to: string): number => {
  const last = dayOf(lastDayOf(month));
  const until = to < lastDayOf(month) ? dayOf(to) : last;
  const days = from > `${month}-01` ? until - dayOf(from) + 1 : until;
  return days === last ? 30 : Math.min(30, days);
};

const isOut = (month: Month, startedOn: string, leftOn: string): boolean =>
  startedOn > lastDayOf(month) || leftOn < `${month}-01`;

export const daysWorked = (month: Month, stay: Stay, count: MonthFacts["partialMonth"]): number => {
  const leftOn = stay.leftOn ?? lastDayOf(month);
  if (isOut(month, stay.startedOn, leftOn)) return 0;
  return count === "calendar"
    ? calendarDays(month, stay.startedOn, leftOn)
    : Math.max(1, paidUpTo(month, leftOn) - lostBefore(month, stay.startedOn));
};

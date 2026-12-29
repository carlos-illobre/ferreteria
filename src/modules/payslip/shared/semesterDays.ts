// RF-RS-15: the days of its half-year somebody worked up to a month, over 180: the limits of the yearly bonus go by them when it is paid in
// proportion (Decreto 433/94, on Ley 24.241 art. 9, point 2; Ley 27.541 art. 22).
import { daysWorked } from "./daysWorked";
import type { MonthFacts } from "./monthTypes";

export const wholeSemester = 180;

export const semesterDays = ({
  month,
  employment,
  partialMonth,
}: Pick<MonthFacts, "month" | "employment" | "partialMonth">): number => {
  const [year, last] = [month.slice(0, 4), Number(month.slice(5))];
  const first = last > 6 ? 7 : 1;
  return Array.from({ length: last - first + 1 }, (_, at) => String(first + at).padStart(2, "0"))
    .map((each) => daysWorked(`${year}-${each}`, employment, partialMonth))
    .reduce((sum, days) => sum + days, 0);
};

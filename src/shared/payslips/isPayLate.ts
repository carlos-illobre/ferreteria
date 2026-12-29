// CU-26: whether the days to pay a month are over: four business days after it ends (LCT art. 128). Mondays to Fridays: nobody loads the
// holidays here, so with one in between it says it a day early.
import { dateOf } from "@modules/es-ar/shared/dateOf";

const isWorkday = (day: string): boolean => ![0, 6].includes(dateOf(day).getUTCDay());

export const isPayLate = (month: string, today: string): boolean => {
  const [year, at] = [Number(month.slice(0, 4)), Number(month.slice(5))];
  const next = new Date(Date.UTC(year, at, 1)).toISOString().slice(0, 7);
  if (today.slice(0, 7) !== next) return today.slice(0, 7) > next;
  const passed = Array.from(
    { length: Number(today.slice(8)) },
    (_, day) => `${next}-${String(day + 1).padStart(2, "0")}`,
  );
  return passed.filter(isWorkday).length > 4;
};

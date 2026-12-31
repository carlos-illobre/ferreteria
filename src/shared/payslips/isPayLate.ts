// CU-26: whether the days to pay a month are over: four business days after it ends (LCT art. 128). Mondays to Fridays, less the
// national holidays that may fall in the first days of a month: the ones of a fixed day (Ley 27.399, art. 1) and the ones that
// go with Easter. The bridge days each year decrees are not known here: with one in between it says it a day early.
import { addDays } from "@modules/es-ar/shared/addDays";
import { dateOf } from "@modules/es-ar/shared/dateOf";
import { easterOf } from "./easterOf";

const fixed = ["01-01", "04-02", "05-01"];

// Carnival's Monday and Tuesday, and Good Friday.
const daysFromEaster = [-48, -47, -2];

const isHoliday = (day: string): boolean => {
  const easter = easterOf(Number(day.slice(0, 4)));
  return fixed.includes(day.slice(5)) || daysFromEaster.some((from) => addDays(easter, from) === day);
};

const isWorkday = (day: string): boolean => ![0, 6].includes(dateOf(day).getUTCDay()) && !isHoliday(day);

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

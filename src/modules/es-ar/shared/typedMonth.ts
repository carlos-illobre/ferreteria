// A month as somebody types it: «4/2027», «04-27», «042027».
import { typedDay } from "./typedDay";

// Its first day is read, with the bars the month has.
const firstDayOf = (month: string): string =>
  month.replace(/^(?=\d{6}$)/, "01").replace(/^(\d{1,2}([/.-]))/, "1$2$1");

// «2027-04»; null when it is not a month.
export const typedMonth = (typed: string): string | null =>
  typedDay(firstDayOf(typed.trim()))?.slice(0, 7) ?? null;

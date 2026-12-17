// CU-16, RF-RE-01, RF-RE-05: how Reportes says a period: its days («Hoy, viernes 11/12», «Del 07/12 al 13/12»,
// «Diciembre», «2026»), what each bar is, and the words that compare it with the one before («que ayer», «que la
// anterior», «que noviembre», «que 2025»).
import { addDays } from "@shared/dates/addDays";
import { dayMonth } from "@shared/dates/dayMonth";
import { weekdayName } from "@shared/dates/weekdayName";
import type { ReportPeriod } from "@shared/reports/types";
import { mondayOf, monthsAfter } from "./reportRange";

export interface PeriodWords {
  range: string;
  stretchName: string;
  than: string;
  // Sales say it when the period before is cut at the same point in a way the words do not tell already.
  salesThan: string;
  // The period itself («Sin costos fijos hoy») and the one before («Sin ventas ayer»).
  now: string;
  before: string;
}

const months = new Intl.DateTimeFormat("es-AR", { month: "long", timeZone: "UTC" });
const monthName = (day: string): string => months.format(new Date(`${day}T12:00:00Z`));

const dayWords = (today: string): PeriodWords => ({
  range: `Hoy, ${weekdayName(today).toLowerCase()} ${dayMonth(today)}`,
  stretchName: "Por hora",
  ...{ than: "que ayer", salesThan: "que ayer", now: "hoy", before: "ayer" },
});

const weekWords = (today: string): PeriodWords => {
  const monday = mondayOf(today);
  return {
    range: `Del ${dayMonth(monday)} al ${dayMonth(addDays(monday, 6))}`,
    stretchName: "Por día",
    ...{
      than: "que la anterior",
      salesThan: "que la anterior",
      now: "esta semana",
      before: "la semana anterior",
    },
  };
};

const monthWords = (today: string): PeriodWords => {
  const [name, before] = [monthName(today), monthName(monthsAfter(today, -1))];
  return {
    range: `${name.charAt(0).toUpperCase()}${name.slice(1)}`,
    stretchName: "Por día",
    ...{
      than: `que ${before}`,
      salesThan: `que ${before} a esta altura`,
      now: "este mes",
      before: `en ${before}`,
    },
  };
};

const yearWords = (today: string): PeriodWords => {
  const before = String(Number(today.slice(0, 4)) - 1);
  return {
    range: today.slice(0, 4),
    stretchName: "Por mes",
    ...{ than: `que ${before}`, salesThan: `que ${before}`, now: "este año", before: `en ${before}` },
  };
};

export const periodWords: Record<ReportPeriod, (today: string) => PeriodWords> = {
  day: dayWords,
  week: weekWords,
  month: monthWords,
  year: yearWords,
};

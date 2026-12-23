// CU-16, RF-RE-01, RF-RE-05: how Reportes says a period: its days («Hoy, viernes 11/12», «Del 07/12 al 13/12»,
// «Diciembre», «2026»), what each bar is, and the words that compare it with the one before up to the same point
// («que ayer a esta hora», «que la anterior a esta altura», «que noviembre a esta altura», «que 2025 a esta altura»).
import { monthName } from "@backend/app/monthName";
import { addDays } from "@modules/es-ar/shared/addDays";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { weekdayName } from "@modules/es-ar/shared/weekdayName";
import type { ReportPeriod } from "@shared/reports/types";
import { mondayOf, monthsAfter } from "./reportRange";

export interface PeriodWords {
  range: string;
  stretchName: string;
  // The period before up to the same point («que ayer a esta hora»).
  than: string;
  // The period itself («Sin costos fijos hoy») and the one before («Sin ventas ayer»).
  now: string;
  before: string;
}

const dayWords = (today: string): PeriodWords => ({
  range: `Hoy, ${weekdayName(today).toLowerCase()} ${dayMonth(today)}`,
  stretchName: "Por hora",
  ...{ than: "que ayer a esta hora", now: "hoy", before: "ayer" },
});

const weekWords = (today: string): PeriodWords => {
  const monday = mondayOf(today);
  return {
    range: `Del ${dayMonth(monday)} al ${dayMonth(addDays(monday, 6))}`,
    stretchName: "Por día",
    ...{
      than: "que la anterior a esta altura",
      now: "esta semana",
      before: "la semana anterior",
    },
  };
};

const monthWords = (today: string): PeriodWords => {
  const [name, before] = [monthName(today.slice(0, 7)), monthName(monthsAfter(today, -1).slice(0, 7))];
  return {
    range: `${name.charAt(0).toUpperCase()}${name.slice(1)}`,
    stretchName: "Por día",
    ...{
      than: `que ${before} a esta altura`,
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
    ...{ than: `que ${before} a esta altura`, now: "este año", before: `en ${before}` },
  };
};

export const periodWords: Record<ReportPeriod, (today: string) => PeriodWords> = {
  day: dayWords,
  week: weekWords,
  month: monthWords,
  year: yearWords,
};

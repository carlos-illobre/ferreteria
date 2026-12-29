// CU-16, RF-RE-01, RF-RE-05 «ventas por hora del día»: the bars of a period: the day by hour (from the first hour with
// a sale, or the current one, to the current one; a paper sale has no time and is in no hour), the week by day from
// Monday, the month by day and the year by month; and which one is still running.
import { shopClock } from "@backend/app/shopClock";
import { sumBy } from "@shared/arrays/sumBy";
import { addDays } from "@modules/es-ar/shared/addDays";
import { daysBetween } from "@modules/es-ar/shared/daysBetween";
import { weekdayName } from "@modules/es-ar/shared/weekdayName";
import type { PeriodReport, ReportPeriod } from "@shared/reports/types";
import type { RangeSale } from "./db/salesOfRange";
import { mondayOf } from "./reportRange";
import { wholePesos } from "./wholePesos";

interface Shape {
  labels: string[];
  // The bar a sale goes in; -1 for none.
  indexOf: (sale: RangeSale) => number;
  current: number;
}

interface Given {
  today: string;
  now: Date;
  sales: RangeSale[];
}

const MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

const hourOf = (instant: string): number => Number(shopClock(new Date(instant)).slice(0, 2));

const dayShape = ({ now, sales }: Given): Shape => {
  const hours = [now.toISOString(), ...sales.flatMap(({ soldAt }) => (soldAt ? [soldAt] : []))].map(hourOf);
  const [first, last] = [Math.min(...hours), Math.max(...hours)];
  return {
    labels: Array.from({ length: last - first + 1 }, (_, index) => String(first + index)),
    indexOf: ({ soldAt }) => (soldAt ? hourOf(soldAt) - first : -1),
    current: hourOf(now.toISOString()) - first,
  };
};

const weekShape = ({ today }: Given): Shape => {
  const monday = mondayOf(today);
  return {
    labels: Array.from({ length: 7 }, (_, index) => weekdayName(addDays(monday, index), true)),
    indexOf: ({ day }) => daysBetween(monday, day),
    current: daysBetween(monday, today),
  };
};

const monthShape = ({ today }: Given): Shape => {
  const days = new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)), 0)).getUTCDate();
  return {
    labels: Array.from({ length: days }, (_, index) => String(index + 1)),
    indexOf: ({ day }) => Number(day.slice(8, 10)) - 1,
    current: Number(today.slice(8, 10)) - 1,
  };
};

const yearShape = ({ today }: Given): Shape => ({
  labels: MONTHS,
  indexOf: ({ day }) => Number(day.slice(5, 7)) - 1,
  current: Number(today.slice(5, 7)) - 1,
});

const shapes: Record<ReportPeriod, (given: Given) => Shape> = {
  day: dayShape,
  week: weekShape,
  month: monthShape,
  year: yearShape,
};

export const salesStretches = (
  period: ReportPeriod,
  given: Given,
): Pick<PeriodReport, "stretches" | "current"> => {
  const { labels, indexOf, current } = shapes[period](given);
  const within = (index: number) => given.sales.filter((sale) => indexOf(sale) === index);
  return {
    stretches: labels.map((label, index) => ({
      label,
      amount: wholePesos(sumBy(within(index), ({ amount }) => amount)),
    })),
    current,
  };
};

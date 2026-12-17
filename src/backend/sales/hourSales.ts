// RF-VE-12: the day's sales by hour, from the first hour with a sale to the last, and the stretch of up to three
// hours with the most sold («16 a 19 h»). Voided and paper sales (without time) are not in it; a return lowers
// its sale's hour.
import { sumBy } from "@shared/arrays/sumBy";
import type { DaySale, HourSales } from "@shared/sales/types";

const STRETCH = 3;

const hourOf = (time: string): number => Number(time.slice(0, 2));

const busiestOf = (hours: HourSales[]): string => {
  const size = Math.min(STRETCH, hours.length);
  const sums = hours.slice(0, hours.length - size + 1).map((_, start) => ({
    start,
    amount: sumBy(hours.slice(start, start + size), ({ amount }) => amount),
  }));
  const best = sums.reduce((most, sum) => (sum.amount > most.amount ? sum : most), { start: 0, amount: -1 });
  const first = Number(hours[best.start]?.hour ?? 0);
  return hours.length ? `${first} a ${first + size} h` : "";
};

export const hourSales = (sales: DaySale[]): { hours: HourSales[]; busiest: string } => {
  const timed = sales.flatMap((sale) => (sale.time && !sale.voidNote ? [{ ...sale, time: sale.time }] : []));
  const marks = timed.map(({ time }) => hourOf(time));
  const [from, to] = [Math.min(...marks), Math.max(...marks)];
  const hours = marks.length
    ? Array.from({ length: to - from + 1 }, (_, index) => {
        const hour = from + index;
        const within = timed.filter(({ time }) => hourOf(time) === hour);
        return { hour: String(hour), amount: sumBy(within, (sale) => sale.total - sale.returned) };
      })
    : [];
  return { hours, busiest: busiestOf(hours) };
};

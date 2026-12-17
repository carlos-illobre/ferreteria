// CU-16, RF-RE-05: each summary number against the period before up to the same point, as a text: «+12 % que la
// anterior a esta altura», «−77 % que ayer a esta hora», «Igual que ayer a esta hora»; «Sin ventas ayer» when the one
// before had nothing to compare with; «Sin costos fijos este mes» when the period has none yet.
import type { PeriodReport } from "@shared/reports/types";
import type { PeriodWords } from "./periodWords";

export type Figures = Record<keyof PeriodReport["changes"], number>;

const thousands = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });

const changeText = (now: number, before: number, than: string): string => {
  const percent = Math.round(((now - before) / Math.abs(before)) * 100);
  if (percent === 0) return `Igual ${than}`;
  return `${percent > 0 ? "+" : "−"}${thousands.format(Math.abs(percent))} % ${than}`;
};

const against = (what: string, words: PeriodWords) => (now: number, before: number, than: string) =>
  before === 0 ? `Sin ${what} ${words.before}` : changeText(now, before, than);

export const changeTexts = (words: PeriodWords, now: Figures, before: Figures): PeriodReport["changes"] => ({
  sales: against("ventas", words)(now.sales, before.sales, words.than),
  profit: against("ganancia", words)(now.profit, before.profit, words.than),
  fixedCosts: now.fixedCosts
    ? against("costos fijos", words)(now.fixedCosts, before.fixedCosts, words.than)
    : `Sin costos fijos ${words.now}`,
  result: against("resultado", words)(now.result, before.result, words.than),
});

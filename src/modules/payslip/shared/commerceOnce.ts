// RF-RS-04 RF-RS-05 RF-RS-15: what is not paid every month and nobody works out here: the yearly bonus of June and December, vacations,
// and the final settlement of who leaves. Each has its line in the months it may be paid, and waits for the accountant's amount: a zero
// says «No corresponde». What is taxable pays its deductions and contributions as the salary does.
import type { Concept, Employment, Month, MonthNews } from "./monthTypes";

export interface OnceAsked {
  month: Month;
  employment: Pick<Employment, "leftOn">;
  news: Pick<MonthNews, "vacationDays">;
}

const written = (id: string, name: string, more: Partial<Concept> = {}): Concept => ({
  ...{ id, name, kind: "taxable", base: [], isAboveScale: true, form: { type: "flat", value: id } },
  ...more,
});

// LCT art. 122: half in June and half in December.
const bonus = written("bonus", "Aguinaldo", { isBonus: true });
const vacation = written("vacation", "Vacaciones");
// Its bonus in proportion pays contributions; holidays not taken and compensations do not (Ley 24.241 arts. 6 and 7).
const finalPay = [
  written("finalPay", "Liquidación final, remunerativo", { isBonus: true }),
  written("finalPayFree", "Liquidación final, no remunerativo", { kind: "nonTaxable", isOutsideDues: true }),
];

export const onceConcepts = ({ month, employment, news }: OnceAsked): Concept[] => [
  ...(["06", "12"].includes(month.slice(5)) ? [bonus] : []),
  ...(news.vacationDays > 0 ? [vacation] : []),
  ...(employment.leftOn?.slice(0, 7) === month ? finalPay : []),
];

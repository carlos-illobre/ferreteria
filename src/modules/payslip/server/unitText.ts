// RF-RS-16: the «Unidad» of a line in words: «11,00 %», «15 días», «1,5 h», «1/12».
import { daysWorked } from "../shared/daysWorked";
import type { Form, MonthFacts, WorkedLine } from "../shared/monthTypes";
import { valueAt } from "../shared/valueAt";
import { formatMoney } from "./formatMoney";

const inDays = (days: number): string => (days === 1 ? "1 día" : `${days} días`);
const withComma = (amount: number): string => String(Math.round(amount * 100) / 100).replace(".", ",");

type FormOf<T extends Form["type"]> = Extract<Form, { type: T }>;
type Words = { [T in Form["type"]]: (form: FormOf<T>, facts: MonthFacts, line: WorkedLine) => string };

const words: Words = {
  // Part time, the base is a full week's: the hours say why the amount is less.
  monthly: (_, { month, employment, partialMonth }) => {
    const days = inDays(daysWorked(month, employment, partialMonth));
    const { hours, fullWeek } = employment;
    return hours < fullWeek ? `${days} · ${withComma(hours)}/${withComma(fullWeek)} h` : days;
  },
  flat: () => "Fijo",
  percent: ({ plus = "" }, { month, values }, { part }) => {
    const more = valueAt(values[plus], month)?.value ?? 0;
    const percent = `${(part / 100).toFixed(2).replace(".", ",")} %`;
    return more === 0 ? percent : `${percent} + ${formatMoney(more).replace(/,00$/, "")}`;
  },
  years: (_, __, { part }) => `${withComma(part / 100)} %`,
  units: ({ units }, { news }) =>
    /[mM]inutes/.test(units) ? `${withComma(news[units] / 60)} h` : inDays(news[units]),
  part: ({ whole }) => `1/${whole}`,
};

const wordsFor = <T extends Form["type"]>(form: FormOf<T>, facts: MonthFacts, line: WorkedLine): string =>
  (words[form.type as T] as Words[T])(form, facts, line);

// A line of the sums has its concept; the income tax, that waits for its amount, is a fixed one.
export const unitText = (facts: MonthFacts, line: WorkedLine): string => {
  const concept = facts.concepts.find(({ id }) => id === line.id);
  return concept ? wordsFor(concept.form, facts, line) : words.flat({ type: "flat", value: "" }, facts, line);
};

// RF-RS-14: an ordinary month of an invented shop worker (Vendedor B, full time, 5 years, December 2026), with what each test
// changes of it. Only for tests: no code of the application reads it.
import { calculate } from "./calculate";
import { paidConcepts, paidValues, proposedChoices, type CountingChoices } from "./commerceConcepts";
import { categories, type Category } from "./commerceScale";
import type { Concept, Employment, MonthFacts, MonthNews, Values, WorkedLine } from "./monthTypes";

export const categoryOf = (id: string): Category => categories.find((one) => one.id === id) as Category;
const usual: MonthNews = { absences: 0, extraMinutes50: 0, extraMinutes100: 0, holidays: 0 };
const fiveYears: Employment = {
  ...{ hours: 48, fullWeek: 48, seniorityFrom: "2021-12-01", startedOn: "2021-12-01", leftOn: null },
};

export interface Asked {
  employment?: Partial<Employment>;
  news?: Partial<MonthNews>;
  choices?: Partial<CountingChoices>;
  month?: string;
  values?: Values;
  concepts?: Concept[];
}

export const factsOf = (asked: Asked): MonthFacts => ({
  month: asked.month ?? "2026-12",
  employment: { ...fiveYears, ...asked.employment },
  news: { ...usual, ...asked.news },
  concepts: asked.concepts ?? paidConcepts({ ...proposedChoices, ...asked.choices }),
  values: asked.values ?? paidValues(categoryOf("salesB")),
});

export const linesOf = (asked: Asked = {}): WorkedLine[] => calculate(factsOf(asked)).lines as WorkedLine[];
export const centsOf = (asked: Asked = {}): Record<string, number> =>
  Object.fromEntries(linesOf(asked).map(({ id, cents }) => [id, cents]));

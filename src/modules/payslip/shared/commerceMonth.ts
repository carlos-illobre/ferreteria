// RF-RS-14: an ordinary month of an invented shop worker (Vendedor B, full time, 5 years, December 2026), with what each test
// changes of it. Only for tests: no code of the application reads it.
import { calculate } from "./calculate";
import { type AgreedKind, paidConcepts, paidValues } from "./commerceConcepts";
import { type CountingChoices, proposedChoices } from "./commerceChoices";
import type { SpecialTasks } from "./commerceTasks";
import { dueConcepts } from "./commerceDues";
import { dueValues, employerProposals } from "./commerceDueValues";
import { categories, type Category } from "./commerceScale";
import type {
  Concept,
  DatedValue,
  Employment,
  MonthFacts,
  MonthNews,
  Values,
  WorkedLine,
} from "./monthTypes";

export const categoryOf = (id = "salesB"): Category => categories.find((one) => one.id === id) as Category;
const usual: MonthNews = {
  ...{
    absences: 0,
    extraMinutes50: 0,
    extraMinutes100: 0,
    minutesAboveDay: 0,
    holidays: 0,
    holidaysOff: 0,
    vacationDays: 0,
  },
};
const noTasks: SpecialTasks = { collectsMoney: false, dressesWindows: false, drivesFar: false };
const fiveYears: Employment = {
  ...{ hours: 48, fullWeek: 48, seniorityFrom: "2021-12-01", startedOn: "2021-12-01", leftOn: null },
};

export interface Asked {
  employment?: Partial<Employment>;
  news?: Partial<MonthNews>;
  choices?: Partial<CountingChoices>;
  category?: string;
  tasks?: Partial<SpecialTasks>;
  month?: string;
  values?: Values;
  concepts?: Concept[];
  agreedKind?: AgreedKind;
  corrections?: Record<string, number>;
}

const choicesOf = (asked: Asked): CountingChoices => ({ ...proposedChoices, ...asked.choices });

const conceptsOf = (asked: Asked): Concept[] =>
  paidConcepts({
    ...{
      category: categoryOf(asked.category),
      choices: choicesOf(asked),
      agreedKind: asked.agreedKind ?? null,
    },
    tasks: { ...noTasks, ...asked.tasks },
  });

export const factsOf = (asked: Asked): MonthFacts => ({
  ...{ month: "2026-12", partialMonth: choicesOf(asked).partialMonth, corrections: asked.corrections ?? {} },
  ...(asked.month === undefined ? {} : { month: asked.month }),
  employment: { ...fiveYears, ...asked.employment },
  news: { ...usual, ...asked.news },
  concepts: asked.concepts ?? conceptsOf(asked),
  values: asked.values ?? paidValues(categoryOf(asked.category)),
});

export const linesOf = (asked: Asked = {}): WorkedLine[] => calculate(factsOf(asked)).lines as WorkedLine[];
export const centsOf = (asked: Asked = {}): Record<string, number> =>
  Object.fromEntries(linesOf(asked).map(({ id, cents }) => [id, cents]));

export const inventedValue = (cents: number): DatedValue[] => [
  { from: "2026-12", until: null, value: cents, source: "invented" },
];
// What has no proposal, filled in with invented amounts.
export const filledIn: Values = {
  ...{
    workRiskRate: inventedValue(300),
    workRiskSum: inventedValue(176500),
  },
  ...{ retirementRate: inventedValue(160), agreementLife: inventedValue(600000) },
};
const receiptValues: Values = {
  ...{ ...dueValues, ...filledIn },
  ...employerProposals({ hasSmallBusinessCertificate: true, payrollSize: 1 }),
};

// The whole receipt, with the deductions and what a small business pays.
export const receiptOf = (asked: Asked = {}): MonthFacts => {
  const facts = factsOf(asked);
  return {
    ...facts,
    concepts: asked.concepts ?? [...facts.concepts, ...dueConcepts(facts.concepts, choicesOf(asked))],
    values: { ...paidValues(categoryOf(asked.category)), ...receiptValues, ...asked.values },
  };
};

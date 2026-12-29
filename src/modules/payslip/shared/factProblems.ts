// RF-RS-65 RNF-30: the facts that cannot be true, before working anything out: each says why, instead of a receipt nobody should
// see or a failure.
import { dayOf, daysWorked, lastDayOf } from "./daysWorked";
import { valuesNeeded } from "./formShares";
import type { Concept, FactProblem, MonthFacts } from "./monthTypes";
import { valueAt } from "./valueAt";

// A hundred million pesos: far over any salary, and far under what stops being exact.
export const greatestCents = 10_000_000_000;

const isCount = (value: number, most: number): boolean =>
  Number.isSafeInteger(value) && value >= 0 && value <= most;

export const isDay = (day: string): boolean => {
  const time = /^\d{4}-\d{2}-\d{2}$/.test(day) ? Date.parse(`${day}T00:00:00Z`) : Number.NaN;
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(day);
};

const areDays = ({ employment }: MonthFacts): boolean =>
  [employment.seniorityFrom, employment.startedOn, employment.leftOn ?? employment.startedOn].every(isDay);

const daysOf = ({ month, employment, partialMonth }: MonthFacts): number =>
  daysWorked(month, employment, partialMonth);

// Whole hours or halves, up to a full week.
const areHours = ({ employment: { hours, fullWeek } }: MonthFacts): boolean =>
  isCount(fullWeek * 2, 96) && isCount(hours * 2, fullWeek * 2) && hours > 0;

// The calendar's days between the first and the last one worked, and the weeks, from Monday to Sunday, they touch.
const calendarOf = ({ month, employment }: MonthFacts): { days: number; weeks: number } => {
  const [first, last] = [`${month}-01`, lastDayOf(month)];
  const { startedOn, leftOn } = employment;
  const from = startedOn > first ? startedOn : first;
  const days = dayOf(leftOn !== null && leftOn < last ? leftOn : last) - dayOf(from) + 1;
  const sinceMonday = (new Date(`${from}T00:00:00Z`).getUTCDay() + 6) % 7;
  return { days, weeks: Math.ceil((sinceMonday + days) / 7) };
};

const areMinutes = (facts: MonthFacts): boolean => {
  const { extraMinutes50, extraMinutes100, minutesAboveDay } = facts.news;
  const { hours, fullWeek } = facts.employment;
  const { days, weeks } = calendarOf(facts);
  const minutes = [extraMinutes50, extraMinutes100, minutesAboveDay];
  const most = days * 24 * 60;
  // Up to the full week, in each of its weeks: someone full time has none.
  const mostAboveDay = (fullWeek - hours) * 60 * weeks;
  const sum = minutes.reduce((all, one) => all + one, 0);
  return (
    minutes.every((one) => isCount(one, most)) &&
    sum <= most &&
    (minutesAboveDay === 0 || minutesAboveDay <= mostAboveDay)
  );
};

// A day is worked, a holiday or missed, only one of them; a holiday at home may fall inside the vacation.
const areHolidays = (facts: MonthFacts): boolean => {
  const { holidays, holidaysOff, absences, vacationDays } = facts.news;
  const { days } = calendarOf(facts);
  const isRoom = (some: number): boolean => some === 0 || some + absences <= days;
  return (
    [holidays, holidaysOff, vacationDays].every((one) => isCount(one, days)) &&
    isRoom(holidays + holidaysOff) &&
    (vacationDays === 0 || isRoom(vacationDays + holidays))
  );
};

// The first value a form needs is a rate, a divisor or an amount; the others are always amounts.
const isFirstTrue = ({ form }: Concept, value: number): boolean => {
  if (form.type === "units") return isCount(value, greatestCents) && value > 0;
  return isCount(value, form.type === "percent" || form.type === "years" ? 10_000 : greatestCents);
};

// One that is not there is missing, not impossible.
const isValueTrue = (concept: Concept, { values, month }: MonthFacts): boolean =>
  valuesNeeded(concept.form).every((id, at) => {
    const value = valueAt(values[id], month)?.value;
    if (value === undefined) return true;
    return at === 0 ? isFirstTrue(concept, value) : isCount(value, greatestCents);
  });

// Written over a line that is there, in whole cents, with the line's own sign.
const isCorrectionTrue = (concept: Concept | undefined, cents: number): boolean =>
  concept !== undefined && isCount(concept.isLess ? -cents : cents, greatestCents);

const areCorrections = ({ concepts, corrections = {} }: MonthFacts): boolean =>
  Object.entries(corrections).every(([id, cents]) =>
    isCorrectionTrue(
      concepts.find((concept) => concept.id === id),
      cents,
    ),
  );

// The amounts written each month: one of a line they do not have would go away without a word (RF-RS-04).
export const writtenAmounts = [
  ...(["cashShortage", "driving"] as const),
  ...(["bonus", "vacation", "finalPay", "finalPayFree"] as const),
];
const areAmounts = ({ concepts, values, month }: MonthFacts): boolean =>
  writtenAmounts.every(
    (id) => concepts.some((concept) => concept.id === id) || (valueAt(values[id], month)?.value ?? 0) === 0,
  );

const dayChecks: readonly (readonly [FactProblem, (facts: MonthFacts) => boolean])[] = [
  ["month", ({ month }) => /^\d{4}-(0[1-9]|1[0-2])$/.test(month)],
  ["dates", areDays],
  ["leftBeforeStarting", ({ employment: { startedOn, leftOn } }) => (leftOn ?? startedOn) >= startedOn],
  ["notEmployed", (facts) => daysOf(facts) > 0],
];
const checks: typeof dayChecks = [
  ["hours", areHours],
  ["absences", (facts) => isCount(facts.news.absences, daysOf(facts))],
  ["news", (facts) => areMinutes(facts) && areHolidays(facts)],
  ["values", (facts) => facts.concepts.every((concept) => isValueTrue(concept, facts))],
  ["corrections", areCorrections],
  ["amounts", areAmounts],
];

export const factProblems = (facts: MonthFacts): FactProblem[] => {
  // Without good dates nothing else can be asked.
  const wrongDay = dayChecks.find(([, isTrue]) => !isTrue(facts));
  return wrongDay ? [wrongDay[0]] : checks.filter(([, isTrue]) => !isTrue(facts)).map(([problem]) => problem);
};

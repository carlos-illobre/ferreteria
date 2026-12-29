// ADR-0061 §2: the base a line is worked out on, before taking its part.
import { daysWorked } from "./daysWorked";
import { asPaid, timeShare } from "./formShares";
import { heldBase, type HeldBase, type Limit } from "./heldBase";
import type { BaseRules, Concept, Form, Measure, MonthFacts, ValueId } from "./monthTypes";
import { semesterDays, wholeSemester } from "./semesterDays";
import { shareOf } from "./shareOf";

export interface BaseTools {
  facts: MonthFacts;
  // The value of the month; every one a form needs is there before working anything out. Without a name, nothing.
  valueOf: (id: ValueId | undefined) => number;
  // What another concept pays under a measure.
  centsOf: (id: string, measure: Measure) => number;
}

const daysOf = ({ month, employment, partialMonth }: MonthFacts): number =>
  daysWorked(month, employment, partialMonth);

// How the concepts under one are measured: units go on a whole month's pay, and some lines on a full week's.
const innerMeasure = (form: Form, measure: Measure): Measure => ({
  ...measure,
  isFullTime: measure.isFullTime || ("isFullTime" in form && form.isFullTime === true),
  isWholeMonth: measure.isWholeMonth || form.type === "units",
});

const cutOf = ({ cut }: BaseRules, { facts, valueOf }: BaseTools): number => {
  if (!cut) return 0;
  const { whole } = timeShare(facts, asPaid);
  const days = daysOf(facts) - (cut.isLessAbsences ? facts.news.absences : 0);
  return shareOf(valueOf(cut.byTime), 2 * facts.employment.hours * days, whole) + valueOf(cut.asIs);
};

const capOf = ({ cap, isCapByDays }: BaseRules, { facts }: BaseTools): Limit | undefined => {
  if (cap === undefined) return undefined;
  const days = isCapByDays ? daysOf(facts) : 30;
  const values = facts.values[cap]?.map((dated) => ({ ...dated, value: shareOf(dated.value, days, 30) }));
  return { id: cap, values };
};

const none: HeldBase = { base: 0, missing: null, isNear: false };

const underRules = (paid: number, rules: BaseRules, tools: BaseTools): HeldBase => {
  // Someone paid nothing owes nothing; someone paid little is not taken under the least base.
  if (paid <= 0) return none;
  const { month, values } = tools.facts;
  const base = Math.max(1, paid - cutOf(rules, tools));
  const floor = rules.floor === undefined ? undefined : { id: rules.floor, values: values[rules.floor] };
  return heldBase(base, month, { floor, cap: capOf(rules, tools) });
};

const sumUnder = ({ base }: Pick<Concept, "base">, measure: Measure, { centsOf }: BaseTools): number =>
  base.reduce((sum, id) => sum + centsOf(id, measure), 0);

// Part time, what is paid or, if it is more, what the scale pays for a full week: what was agreed on top is never doubled.
const leastFullTime = (
  paid: number,
  scale: Measure & { base: Concept["base"] },
  tools: BaseTools,
): number => {
  const { hours, fullWeek } = tools.facts.employment;
  return hours >= fullWeek || paid <= 0 ? paid : Math.max(paid, sumUnder(scale, scale, tools));
};
const fullScale: Measure = { ...asPaid, isFullTime: true, isScale: true };

// Half of a monthly limit, by the days of the half-year: 180 make it whole.
const halfBy = (limit: number, facts: MonthFacts): number =>
  shareOf(limit, semesterDays(facts), 2 * wholeSemester);

const halfLimit = (id: ValueId | undefined, facts: MonthFacts): Limit | undefined => {
  if (id === undefined) return undefined;
  return { id, values: facts.values[id]?.map((dated) => ({ ...dated, value: halfBy(dated.value, facts) })) };
};

const bonusCut = ({ cut }: BaseRules, { facts, valueOf }: BaseTools): number => {
  const { hours, fullWeek } = facts.employment;
  return shareOf(halfBy(valueOf(cut?.byTime), facts), 2 * hours, 2 * fullWeek);
};

// The yearly bonus on its own (Decreto 433/94, point 2 on art. 9; Ley 27.541 art. 22). The $ 10.000 of a small payroll are of the month
// (art. 23), so they are not taken off again.
const bonusUnder = (paid: number, rules: BaseRules, tools: BaseTools): HeldBase => {
  if (paid <= 0) return none;
  const { facts } = tools;
  const cut = bonusCut(rules, tools);
  const limits = { floor: halfLimit(rules.floor, facts), cap: halfLimit(rules.cap, facts) };
  return heldBase(Math.max(1, paid - cut), facts.month, limits);
};

const together = (one: HeldBase, other: HeldBase): HeldBase => ({
  base: one.base + other.base,
  missing: one.missing ?? other.missing,
  isNear: one.isNear || other.isNear,
});

// The month's pay and, apart, the bonus in it.
const partsOf = ({ base }: Concept, rules: BaseRules, { facts }: BaseTools): Concept["base"][] => {
  const bonus = new Set(facts.concepts.filter(({ isBonus }) => isBonus).map(({ id }) => id));
  const isApart = (id: string): boolean => rules.isBonusApart === true && bonus.has(id);
  return [base.filter((id) => !isApart(id)), base.filter(isApart)];
};

const rulesOf = (form: Form): BaseRules | undefined => (form.type === "percent" ? form.rules : undefined);

// What the concepts under it are paid.
const overOthers = (concept: Concept, measure: Measure, tools: BaseTools): HeldBase => {
  const inner = innerMeasure(concept.form, measure);
  const rules = rulesOf(concept.form);
  if (!rules) return { ...none, base: sumUnder(concept, inner, tools) };
  const [month = [], bonus = []] = partsOf(concept, rules, tools);
  const paid = sumUnder({ base: month }, inner, tools);
  const least = rules.isLeastFullTime ? leastFullTime(paid, { ...fullScale, base: month }, tools) : paid;
  return together(
    underRules(least, rules, tools),
    bonusUnder(sumUnder({ base: bonus }, inner, tools), rules, tools),
  );
};

export const baseOf = (concept: Concept, measure: Measure, tools: BaseTools): HeldBase => {
  const { form } = concept;
  return form.type === "monthly" || form.type === "flat"
    ? { ...none, base: tools.valueOf(form.value) }
    : overOthers(concept, measure, tools);
};

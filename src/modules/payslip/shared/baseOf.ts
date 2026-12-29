// ADR-0061 §2: the base a line is worked out on, before taking its part.
import { daysWorked } from "./daysWorked";
import { asPaid, timeShare } from "./formShares";
import { heldBase, type HeldBase, type Limit } from "./heldBase";
import type { BaseRules, Concept, Form, Measure, MonthFacts, ValueId } from "./monthTypes";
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

const underRules = (paid: number, rules: BaseRules, tools: BaseTools): HeldBase => {
  // Someone paid nothing owes nothing; someone paid little is not taken under the least base.
  if (paid <= 0) return { base: 0, missing: null };
  const { month, values } = tools.facts;
  const base = Math.max(1, paid - cutOf(rules, tools));
  const floor = rules.floor === undefined ? undefined : { id: rules.floor, values: values[rules.floor] };
  return heldBase(base, month, { floor, cap: capOf(rules, tools) });
};

const sumUnder = ({ base }: Concept, measure: Measure, { centsOf }: BaseTools): number =>
  base.reduce((sum, id) => sum + centsOf(id, measure), 0);

// Part time, what is paid or, if it is more, what the scale pays for a full week: what was agreed on top is never doubled.
const leastFullTime = (paid: number, concept: Concept, tools: BaseTools): number => {
  const { hours, fullWeek } = tools.facts.employment;
  if (hours >= fullWeek || paid <= 0) return paid;
  return Math.max(paid, sumUnder(concept, { ...asPaid, isFullTime: true, isScale: true }, tools));
};

// What the concepts under it are paid.
const overOthers = (concept: Concept, measure: Measure, tools: BaseTools): HeldBase => {
  const { form } = concept;
  const paid = sumUnder(concept, innerMeasure(form, measure), tools);
  const rules = form.type === "percent" ? form.rules : undefined;
  if (!rules) return { base: paid, missing: null };
  return underRules(rules.isLeastFullTime ? leastFullTime(paid, concept, tools) : paid, rules, tools);
};

export const baseOf = (concept: Concept, measure: Measure, tools: BaseTools): HeldBase => {
  const { form } = concept;
  return form.type === "monthly" || form.type === "flat"
    ? { base: tools.valueOf(form.value), missing: null }
    : overOthers(concept, measure, tools);
};

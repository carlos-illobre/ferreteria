// ADR-0061 §2: the base a line is worked out on, before taking its part.
import { daysWorked } from "./daysWorked";
import { timeShare } from "./formShares";
import { heldBase, type HeldBase, type Limit } from "./heldBase";
import type { BaseRules, Concept, Form, Measure, MonthFacts, ValueId } from "./monthTypes";
import { shareOf } from "./shareOf";

export interface BaseTools {
  facts: MonthFacts;
  // The value of the month; every one a form needs is there before working anything out.
  valueOf: (id: ValueId) => number;
  // What another concept pays under a measure.
  centsOf: (id: string, measure: Measure) => number;
}

// How the concepts under one are measured: units go on a whole month's pay, and some lines on a full week's.
const innerMeasure = (form: Form, measure: Measure): Measure => ({
  isFullTime: measure.isFullTime || ("isFullTime" in form && form.isFullTime === true),
  isWholeMonth: measure.isWholeMonth || form.type === "units",
});

const cutOf = ({ cut }: BaseRules, { facts, valueOf }: BaseTools): number => {
  if (!cut) return 0;
  const { part, whole } = timeShare(facts, { isFullTime: false, isWholeMonth: false });
  return shareOf(valueOf(cut.byTime), part, whole) + valueOf(cut.asIs);
};

const underRules = (paid: number, rules: BaseRules, tools: BaseTools): HeldBase => {
  const { month, values } = tools.facts;
  const limitOf = (id: ValueId | undefined): Limit | undefined =>
    id === undefined ? undefined : { id, values: values[id] };
  // Someone paid nothing owes nothing; someone paid little is not taken under the least base.
  const base = paid === 0 ? 0 : Math.max(1, paid - cutOf(rules, tools));
  return heldBase(base, month, { floor: limitOf(rules.floor), cap: limitOf(rules.cap) });
};

// What the concepts under it are paid.
const overOthers = ({ form, base }: Concept, measure: Measure, tools: BaseTools): HeldBase => {
  const inner = innerMeasure(form, measure);
  const paid = base.reduce((sum, id) => sum + tools.centsOf(id, inner), 0);
  const rules = form.type === "percent" ? form.rules : undefined;
  return rules ? underRules(paid, rules, tools) : { base: paid, missing: null };
};

export const baseOf = (concept: Concept, measure: Measure, tools: BaseTools): HeldBase => {
  const { form } = concept;
  if (form.type === "monthly") return { base: tools.valueOf(form.value), missing: null };
  if (form.type !== "flat") return overOthers(concept, measure, tools);
  const isPaid = daysWorked(tools.facts.month, tools.facts.employment) > 0;
  return { base: isPaid ? tools.valueOf(form.value) : 0, missing: null };
};

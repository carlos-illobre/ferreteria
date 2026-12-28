// RF-RS-05 RF-RS-18: the income tax is never worked out here. From the pay the accountant says, its line is there and waits
// for an amount: until someone writes it, or a zero for «No corresponde», the month has no lines.
import { calculate } from "./calculate";
import type { Concept, MonthFacts, WorkedMonth } from "./monthTypes";
import { totalsOf } from "./totalsOf";
import { valueAt } from "./valueAt";

const incomeTax: Concept = {
  ...{ id: "incomeTax", kind: "deduction", name: "Impuesto a las Ganancias", base: [], isByLaw: true },
  form: { type: "flat", value: "incomeTax" },
};

export const withIncomeTax = (facts: MonthFacts): WorkedMonth => {
  const worked = calculate(facts);
  if (!worked.lines) return worked;
  const from = valueAt(facts.values.incomeTaxFrom, facts.month);
  if (!from) return { lines: null, missing: ["incomeTaxFrom"] };
  return totalsOf(worked.lines).gross < from.value
    ? worked
    : calculate({ ...facts, concepts: [...facts.concepts, incomeTax] });
};

// RF-RS-05 RF-RS-18: the income tax is never worked out here. From the pay the accountant says, its line is there and waits
// for an amount: until someone writes it, or a zero for «No corresponde», the month has no lines. The amount may come as a value
// or written over the line, as any other correction.
import { calculate } from "./calculate";
import type { Concept, DatedValue, MonthFacts, WorkedMonth } from "./monthTypes";
import { totalsOf } from "./totalsOf";
import { valueAt } from "./valueAt";

const id = "incomeTax";
const incomeTax: Concept = {
  ...{ id, kind: "deduction", name: "Impuesto a las Ganancias", base: [], isByLaw: true },
  form: { type: "flat", value: id },
};

const withLine = (facts: MonthFacts): WorkedMonth => {
  const { corrections, values, month } = facts;
  // Written with no value under it: nothing had been worked out.
  const none: DatedValue[] = [{ from: month, until: month, value: 0, source: "" }];
  const isWritten = corrections?.[id] !== undefined && valueAt(values[id], month) === null;
  return calculate({
    ...facts,
    concepts: [...facts.concepts, incomeTax],
    values: isWritten ? { ...values, [id]: none } : values,
  });
};

const withoutLine = (facts: MonthFacts): WorkedMonth => {
  const worked = calculate(facts);
  if (!worked.lines) return worked;
  const from = valueAt(facts.values.incomeTaxFrom, facts.month);
  if (!from) return { lines: null, missing: ["incomeTaxFrom"], problems: [] };
  return totalsOf(worked.lines).gross < from.value ? worked : withLine(facts);
};

export const withIncomeTax = (facts: MonthFacts): WorkedMonth =>
  facts.corrections?.[id] === undefined ? withoutLine(facts) : withLine(facts);

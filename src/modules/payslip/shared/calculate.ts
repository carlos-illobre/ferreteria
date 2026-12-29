// RF-RS-04 RF-RS-14 RF-RS-16 ADR-0061 §2: the lines of a month, from concepts that are only data. With a value missing or facts
// that cannot be true there are no lines at all: neither is ever a zero.
import { factProblems } from "./factProblems";
import { asPaid, valuesNeeded } from "./formShares";
import type { DatedValue, MonthFacts, ValueId, WorkedLine, WorkedMonth } from "./monthTypes";
import { totalsOf } from "./totalsOf";
import { valueAt } from "./valueAt";
import { createWorker, type FoundValues } from "./worker";

const valuesFor = ({ concepts, values, month }: MonthFacts): FoundValues =>
  new Map(concepts.flatMap(({ form }) => valuesNeeded(form)).map((id) => [id, valueAt(values[id], month)]));

const lineFrom =
  (found: FoundValues, work: ReturnType<typeof createWorker>["work"]) =>
  ({ id, kind, name, form, group }: MonthFacts["concepts"][number]): WorkedLine => {
    const used: DatedValue | null | undefined = found.get(valuesNeeded(form)[0] ?? "");
    return { id, kind, name, group: group ?? null, ...work(id, asPaid), source: used?.source ?? null };
  };

const without = (missing: ValueId[]): WorkedMonth => ({ lines: null, missing, problems: [] });

export const calculate = (facts: MonthFacts): WorkedMonth => {
  const problems = factProblems(facts);
  if (problems.length > 0) return { lines: null, missing: [], problems };
  const found = valuesFor(facts);
  const absent = [...found].filter(([, value]) => value === null).map(([id]) => id);
  if (absent.length > 0) return without(absent);
  const { work, missing, near } = createWorker(facts, found);
  const worked = facts.concepts.map(lineFrom(found, work));
  if (missing.size > 0) return without([...missing]);
  const lines = worked.filter(({ cents, calculated }) => cents !== 0 || calculated !== 0);
  return {
    ...{ lines, missing: null, problems: null, isNearLimit: near.size > 0 },
    warnings: totalsOf(lines).net < 0 ? ["netBelowZero"] : [],
  };
};

// RF-RS-04 RF-RS-14 RF-RS-16 ADR-0061 §2: the lines of a month, from concepts that are only data. With a value missing
// there are no lines at all: what is missing is never a zero.
import { shareFor, valueIdOf } from "./formShares";
import type {
  Concept,
  DatedValue,
  Measure,
  MonthFacts,
  ValueId,
  WorkedLine,
  WorkedMonth,
} from "./monthTypes";
import { shareOf } from "./shareOf";
import { valueAt } from "./valueAt";

interface Worked {
  base: number;
  part: number;
  whole: number;
  cents: number;
}

// Each value the concepts need, as it is in the month.
const valuesFor = ({ concepts, values, month }: MonthFacts): Map<ValueId, DatedValue | null> => {
  const ids = concepts.map(({ form }) => valueIdOf(form)).filter((id) => id !== null);
  return new Map(ids.map((id) => [id, valueAt(values[id], month)]));
};

const isLost = ({ absencesAllowed }: Concept, { news }: MonthFacts): boolean =>
  absencesAllowed !== undefined && news.absences > absencesAllowed;

// Works each concept out once for each measure: a base is asked again by every line on top of it.
const createWorker = (
  facts: MonthFacts,
  valueOf: (id: ValueId | null) => number,
): ((id: string, measure: Measure) => Worked) => {
  const byId = new Map(facts.concepts.map((concept) => [concept.id, concept]));
  const done = new Map<string, Worked>();
  const conceptOf = (id: string): Concept => {
    const concept = byId.get(id);
    if (!concept) throw new Error(`No concept «${id}» to work on`);
    return concept;
  };
  const baseOf = ({ form, base }: Concept, measure: Measure): number =>
    form.type === "monthly"
      ? valueOf(form.value)
      : base.reduce((sum, id) => sum + work(id, measure).cents, 0);
  const workOut = (concept: Concept, measure: Measure): Worked => {
    const { form, isLess } = concept;
    const { part, whole } = shareFor(form, facts, { value: valueOf(valueIdOf(form)), measure });
    const base = baseOf(concept, form.type === "units" ? form.measure : measure);
    const cents = isLost(concept, facts) ? 0 : shareOf(isLess ? -base : base, part, whole);
    return { base, part, whole, cents };
  };
  const work = (id: string, measure: Measure): Worked => {
    const key = `${id} ${measure}`;
    const worked = done.get(key) ?? workOut(conceptOf(id), measure);
    done.set(key, worked);
    return worked;
  };
  return work;
};

export const calculate = (facts: MonthFacts): WorkedMonth => {
  const values = valuesFor(facts);
  const missing = [...values].filter(([, found]) => found === null).map(([id]) => id);
  if (missing.length > 0) return { lines: null, missing };
  // What needs no value reads none.
  const found = (id: ValueId | null): DatedValue | null => values.get(id ?? "") ?? null;
  const work = createWorker(facts, (id) => Number(found(id)?.value));
  const lines = facts.concepts.map(({ id, kind, name, form }): WorkedLine => ({
    ...{ id, kind, name, ...work(id, "paid") },
    source: found(valueIdOf(form))?.source ?? null,
  }));
  return { lines: lines.filter(({ cents }) => cents !== 0), missing: null };
};

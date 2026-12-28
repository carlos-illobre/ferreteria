// RF-RS-04 RF-RS-14 RF-RS-16 ADR-0061 §2: the lines of a month, from concepts that are only data. With a value missing
// there are no lines at all: what is missing is never a zero.
import { baseOf } from "./baseOf";
import { correctedCents } from "./correctedCents";
import { shareFor, valuesNeeded } from "./formShares";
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
  calculated: number;
  cents: number;
}

type FoundValues = Map<ValueId, DatedValue | null>;

const paid: Measure = { isFullTime: false, isWholeMonth: false };

const valuesFor = ({ concepts, values, month }: MonthFacts): FoundValues =>
  new Map(concepts.flatMap(({ form }) => valuesNeeded(form)).map((id) => [id, valueAt(values[id], month)]));

const isLost = ({ absencesAllowed }: Concept, { news }: MonthFacts): boolean =>
  absencesAllowed !== undefined && news.absences > absencesAllowed;

// The amount a percentage adds on top, when there is something to pay.
const plusOf = ({ form }: Concept, base: number): ValueId | undefined =>
  form.type === "percent" && base !== 0 ? form.plus : undefined;

interface Worker {
  work: (id: string, measure: Measure) => Worked;
  // The limits that turned out to matter and are not known for the month (RF-RS-22).
  missing: Set<ValueId>;
}

// Works each concept out once for each measure: a base is asked again by every line on top of it.
const createWorker = (facts: MonthFacts, found: FoundValues): Worker => {
  const byId = new Map(facts.concepts.map((concept) => [concept.id, concept]));
  const done = new Map<string, Worked>();
  const missing = new Set<ValueId>();
  const valueOf = (id: ValueId | undefined): number => found.get(id ?? "")?.value ?? 0;
  const conceptOf = (id: string): Concept => {
    const concept = byId.get(id);
    if (!concept) throw new Error(`No concept «${id}» to work on`);
    return concept;
  };
  const tools = { facts, valueOf, centsOf: (id: string, measure: Measure) => work(id, measure).cents };
  const workOut = (concept: Concept, measure: Measure): Worked => {
    const { form, isLess } = concept;
    const held = baseOf(concept, measure, tools);
    if (held.missing) missing.add(held.missing);
    const { part, whole } = shareFor(form, facts, { value: valueOf(valuesNeeded(form)[0]), measure });
    const share = isLost(concept, facts) ? 0 : shareOf(isLess ? -held.base : held.base, part, whole);
    const calculated = share + valueOf(plusOf(concept, held.base));
    return { base: held.base, part, whole, calculated, cents: calculated };
  };
  // What depends on a corrected line goes on from what was written (RF-RS-26).
  const correct = (id: string, measure: Measure, worked: Worked): Worked => {
    const written = facts.corrections?.[id];
    if (written === undefined) return worked;
    const { calculated } = measure === paid ? worked : work(id, paid);
    return { ...worked, cents: correctedCents(facts, measure, { ...worked, written, paid: calculated }) };
  };
  const work = (id: string, measure: Measure): Worked => {
    const key = `${id} ${measure.isFullTime} ${measure.isWholeMonth}`;
    const worked = done.get(key) ?? correct(id, measure, workOut(conceptOf(id), measure));
    done.set(key, worked);
    return worked;
  };
  return { work, missing };
};

export const calculate = (facts: MonthFacts): WorkedMonth => {
  const found = valuesFor(facts);
  const absent = [...found].filter(([, value]) => value === null).map(([id]) => id);
  if (absent.length > 0) return { lines: null, missing: absent };
  const { work, missing } = createWorker(facts, found);
  // A correction of a line that is not there would be lost in silence: this throws.
  for (const id of Object.keys(facts.corrections ?? {})) work(id, paid);
  const lines = facts.concepts.map(({ id, kind, name, form, group = null }): WorkedLine => ({
    ...{ id, kind, name, group, ...work(id, paid) },
    source: found.get(valuesNeeded(form)[0] ?? "")?.source ?? null,
  }));
  if (missing.size > 0) return { lines: null, missing: [...missing] };
  return { lines: lines.filter(({ cents, calculated }) => cents !== 0 || calculated !== 0), missing: null };
};

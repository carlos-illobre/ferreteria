// ADR-0061 §2: works each concept out once for each measure: a base is asked again by every line on top of it.
import { baseOf, type BaseTools } from "./baseOf";
import { correctedCents } from "./correctedCents";
import { asPaid, shareFor, type Share, valuesNeeded } from "./formShares";
import type { Concept, DatedValue, Measure, MonthFacts, ValueId } from "./monthTypes";
import { shareOf } from "./shareOf";

export interface Worked {
  base: number;
  part: number;
  whole: number;
  calculated: number;
  cents: number;
}

export type FoundValues = Map<ValueId, DatedValue | null>;

export interface Worker {
  work: (id: string, measure: Measure) => Worked;
  // The limits that turned out to matter and are not known for the month (RF-RS-22).
  missing: Set<ValueId>;
  // The concepts whose base is close to a limit.
  near: Set<string>;
}

const nothing: Worked = { base: 0, part: 0, whole: 1, calculated: 0, cents: 0 };

const isLost = ({ absencesAllowed }: Concept, { news }: MonthFacts): boolean =>
  absencesAllowed !== undefined && news.absences > absencesAllowed;

// The amount a percentage adds on top, when there is something to pay.
const plusOf = ({ form }: Concept, base: number): ValueId | undefined =>
  form.type === "percent" && base !== 0 ? form.plus : undefined;

// What the concept takes of its base this month.
const shareIn = (concept: Concept, facts: MonthFacts, asked: { base: number; share: Share }): number => {
  const { base, share } = asked;
  return isLost(concept, facts) ? 0 : shareOf(concept.isLess ? -base : base, share.part, share.whole);
};

const createWorkOut =
  (tools: BaseTools, { missing, near }: Pick<Worker, "missing" | "near">) =>
  (concept: Concept, measure: Measure): Worked => {
    const { form } = concept;
    const { base, missing: limit, isNear } = baseOf(concept, measure, tools);
    if (limit) missing.add(limit);
    if (isNear) near.add(concept.id);
    const value = tools.valueOf(valuesNeeded(form)[0]);
    const share = shareFor(form, tools.facts, { value, measure });
    const calculated = shareIn(concept, tools.facts, { base, share }) + tools.valueOf(plusOf(concept, base));
    return { base, ...share, calculated, cents: calculated };
  };

export const createWorker = (facts: MonthFacts, found: FoundValues): Worker => {
  const byId = new Map(facts.concepts.map((concept) => [concept.id, concept]));
  const done = new Map<string, Worked>();
  const limits = { missing: new Set<ValueId>(), near: new Set<string>() };
  const conceptOf = (id: string): Concept => {
    const concept = byId.get(id);
    if (!concept) throw new Error(`No concept «${id}» to work on`);
    return concept;
  };
  const workOut = createWorkOut(
    {
      facts,
      valueOf: (id) => found.get(id ?? "")?.value ?? 0,
      centsOf: (id, measure) => work(id, measure).cents,
    },
    limits,
  );
  // What depends on a corrected line goes on from what was written (RF-RS-26).
  const correct = (id: string, measure: Measure, worked: Worked): Worked => {
    const written = facts.corrections?.[id];
    if (written === undefined) return worked;
    const { calculated } = measure === asPaid ? worked : work(id, asPaid);
    return { ...worked, cents: correctedCents(facts, measure, { ...worked, written, paid: calculated }) };
  };
  const workNew = (id: string, measure: Measure): Worked => {
    const concept = conceptOf(id);
    if (measure.isScale && concept.isAboveScale) return nothing;
    return correct(id, measure, workOut(concept, measure));
  };
  const work = (id: string, measure: Measure): Worked => {
    const key = `${id} ${measure.isFullTime} ${measure.isWholeMonth} ${measure.isScale}`;
    const worked = done.get(key) ?? workNew(id, measure);
    done.set(key, worked);
    return worked;
  };
  return { work, ...limits };
};

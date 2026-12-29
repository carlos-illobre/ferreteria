// RF-RS-60 RF-RS-62: what comes proposed for each datum, from the law, the agreement and what is already known. Proposals are
// worked out, never stored: confirming one stores what was seen. Without an entry here nobody proposes anything.
import { proposedChoices } from "./commerceChoices";
import { paidValues } from "./commerceConcepts";
import { dueValues, employerProposals } from "./commerceDueValues";
import { categories } from "./commerceScale";
import type { DatedValue, Month, ValueId, Values } from "./monthTypes";
import type { Contents, SettingId } from "./settings";
import { valueAt } from "./valueAt";

export interface ProposalFacts {
  month: Month;
  startedOn: string;
  // What another datum says, confirmed or proposed; null if nobody knows.
  read: (setting: SettingId) => unknown;
}
export interface Proposal {
  content: unknown;
  until: Month | null;
  source: string;
}
type Propose = (facts: ProposalFacts) => Proposal | null;
type Amounts = Readonly<Record<ValueId, number>>;

const plain = (content: unknown): Proposal => ({ content, until: null, source: "" });

// Several values of a month as one content, up to the month the first of them ends in; none if one is not known.
const fromValues =
  (values: Values, ids: readonly ValueId[], contentOf: (found: Amounts) => unknown): Propose =>
  ({ month }) => {
    const found = ids.flatMap((id): [ValueId, DatedValue][] => {
      const value = valueAt(values[id], month);
      return value ? [[id, value]] : [];
    });
    if (found.length < ids.length) return null;
    const [until = null] = found.flatMap(([, value]) => value.until ?? []).toSorted();
    const sources = [...new Set(found.map(([, { source }]) => source))].join(" · ");
    const amounts = Object.fromEntries(found.map(([id, { value }]) => [id, value]));
    return { content: contentOf(amounts), until, source: sources };
  };
const asTheyAre = (values: Values, ids: readonly ValueId[]): Propose =>
  fromValues(values, ids, (found) => found);
const only = (values: Values, id: ValueId): Propose => fromValues(values, [id], (found) => found[id]);

const lawValues: Values = Object.assign({}, dueValues, ...categories.slice(0, 1).map(paidValues));
const fixed = employerProposals({ hasSmallBusinessCertificate: true, payrollSize: 1 });

const contributions: Propose = (facts) => {
  const [certificate, size] = [facts.read("certificate"), facts.read("payroll")];
  if (typeof certificate !== "boolean" || typeof size !== "number") return null;
  const proposed = employerProposals({ hasSmallBusinessCertificate: certificate, payrollSize: size });
  const ids = ["socialSecurityRate", "employerPamiRate", "laborFundRate", "contributionCut"];
  const withSplit = (split: Amounts): unknown => ({ hasCertificate: certificate, ...split });
  return fromValues({ ...dueValues, ...proposed }, ids, withSplit)(facts);
};

// Decreto 433/94, on art. 9 of Ley 24.241, point 2; and what is taken off the business's base, Ley 27.541 art. 22.
const bonusLaw =
  "https://www.argentina.gob.ar/normativa/nacional/decreto-433-1994-10844/actualizacion · https://www.argentina.gob.ar/normativa/nacional/ley-27541-333564/actualizacion";
const choices = Object.fromEntries(
  Object.entries(proposedChoices).map(([id, content]) => [
    `choice.${id}`,
    () => ({ ...plain(content), source: id === "isBonusApart" ? bonusLaw : "" }),
  ]),
);

const proposals: Partial<Record<SettingId, Propose>> = {
  ...choices,
  category: () => plain("salesB"),
  seniorityFrom: ({ startedOn }) => plain(startedOn),
  hours: () => plain({ hours: 48, fullWeek: 48 } satisfies Contents["hours"]),
  agreedPay: () => plain({ as: "none" } satisfies Contents["agreedPay"]),
  dues: asTheyAre(dueValues, ["unionRate", "federationRate"]),
  contributions,
  lifeInsurance: only(fixed, "lifeInsurance"),
  agreementHealth: only(fixed, "agreementHealth"),
  // INACAP: 0,50 % (its circular of October to December 2026).
  trainingRate: () => plain(50),
  hoursInMonth: only(lawValues, "hoursInMonth"),
  daysForAbsence: only(lawValues, "daysForAbsence"),
  law: asTheyAre(lawValues, [
    ...["pensionRate", "pamiRate", "healthRate"],
    ...["employerHealthRate", "yearRate", "daysForHoliday"],
  ]),
  bases: fromValues(dueValues, ["leastBase", "greatestBase"], ({ leastBase, greatestBase }) => ({
    ...{ least: leastBase, greatest: greatestBase },
  })),
};

export const proposeSetting = (setting: SettingId, facts: ProposalFacts): Proposal | null =>
  proposals[setting]?.(facts) ?? null;

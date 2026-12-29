// RF-RS-20 RF-RS-60: the data the accountant filled in, as the values and the concepts the sums read in a month.
import { type CountingChoices, proposedChoices } from "./commerceChoices";
import { type AgreedKind, paidConcepts } from "./commerceConcepts";
import { dueConcepts } from "./commerceDues";
import { dueValues, employerProposals } from "./commerceDueValues";
import { categories, type Category } from "./commerceScale";
import type { Concept, DatedValue, Month, Values } from "./monthTypes";
import { factoryScale, hasMonth, type ScaleContent, scaleValues } from "./scaleContent";
import type { Reading, SettingReader } from "./settingReader";
import type { Contents, SettingId } from "./settings";
import { newestOf, type PayrollRecord, type ScaleRow } from "./settledRows";

const choiceIds = Object.keys(proposedChoices) as (keyof CountingChoices)[];

export const choicesFrom = (read: SettingReader): CountingChoices =>
  Object.assign({}, ...choiceIds.map((id) => ({ [id]: read(`choice.${id}`).content }))) as CountingChoices;

export type ScaleReading =
  { state: "confirmed" | "proposed"; scale: ScaleContent } | { state: "missing"; scale: null };

export const scaleIn = (scales: readonly ScaleRow[], month: Month): ScaleReading => {
  const row = newestOf(scales.filter(({ content }) => hasMonth(content, month)));
  if (row) return { state: "confirmed", scale: row.content };
  return hasMonth(factoryScale, month)
    ? { state: "proposed", scale: factoryScale }
    : { state: "missing", scale: null };
};

// A content's numbers as values of the month. What nobody knows has none, and the sums say it is missing.
const inMonth = (month: Month, { source }: Reading<unknown>, amounts: object): Values =>
  Object.fromEntries(
    Object.entries(amounts)
      .filter(([, value]) => typeof value === "number")
      .map(([id, value]) => [id, [{ from: month, until: month, value: value as number, source }]]),
  );

const single = [
  ...(["lifeInsurance", "agreementHealth", "retirementRate", "agreementLife"] as const),
  ...(["incomeTaxFrom", "hoursInMonth", "daysForAbsence"] as const),
];

// Every base known, whatever its month: far from them an old one will do (heldBase.ts). A confirmed one takes the place of the
// proposed one of its month.
const basesFrom = ({ rows }: PayrollRecord): Values => {
  const known = rows
    .filter(({ setting }) => setting === "bases")
    .toSorted((one, other) => other.version - one.version);
  const dated = (id: keyof Contents["bases"], factory: readonly DatedValue[] = []): DatedValue[] => [
    ...known.map(({ content, from, until, source }) => ({
      ...{ from, until, source, value: (content as Contents["bases"])[id] },
    })),
    ...factory.filter(({ from }) => !known.some((row) => row.from === from)),
  ];
  return {
    leastBase: dated("least", dueValues.leastBase),
    greatestBase: dated("greatest", dueValues.greatestBase),
  };
};

export const categoryFrom = (read: SettingReader): Category =>
  categories.find(({ id }) => id === read("category").content) as Category;

const scaleValuesIn = (record: PayrollRecord, read: SettingReader, month: Month): Values => {
  const { scale } = scaleIn(record.scales, month);
  const { content: trainingRate } = read("trainingRate");
  return scale ? scaleValues(scale, categoryFrom(read).id, Number(trainingRate)) : {};
};

export const valuesFrom = (record: PayrollRecord, read: SettingReader, month: Month): Values => {
  const whole = (["law", "dues", "contributions"] as const satisfies SettingId[]).map((id) =>
    inMonth(month, read(id), { ...read(id).content }),
  );
  const alone = single.map((id) => inMonth(month, read(id), { [id]: read(id).content }));
  const risk = read("workRisk");
  const { smallPayrollCut = [] } = employerProposals({
    ...{ hasSmallBusinessCertificate: true, payrollSize: Number(read("payroll").content) },
  });
  return {
    ...(Object.assign({}, ...whole, ...alone) as Values),
    ...inMonth(month, risk, { workRiskRate: risk.content?.rate, workRiskSum: risk.content?.cents }),
    ...{ ...scaleValuesIn(record, read, month), ...basesFrom(record), smallPayrollCut },
  };
};

export const conceptsFrom = (read: SettingReader, agreedKind: AgreedKind | null): Concept[] => {
  const choices = choicesFrom(read);
  const tasks = {
    collectsMoney: read("collectsMoney").content,
    dressesWindows: read("dressesWindows").content,
    drivesFar: read("drivesFar").content,
  };
  const paid = paidConcepts({ category: categoryFrom(read), tasks, choices, agreedKind });
  return [...paid, ...dueConcepts(paid, choices)];
};

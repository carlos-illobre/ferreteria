// Only for tests: an invented employee and business with everything the accountant has to fill in, confirmed in December 2026.
import { calculate } from "./calculate";
import type { Month, MonthNews, WorkedLine } from "./monthTypes";
import { factoryScale } from "./scaleContent";
import { proposeSetting } from "./settingProposals";
import { type Contents, type SettingId, settings } from "./settings";
import type { PayrollRecord, SettingRow } from "./settledRows";
import { type AskedMonth, type SettledMonth, settleMonth } from "./settleMonth";
import { totalsOf } from "./totalsOf";

export const december: Month = "2026-12";
const facts = { startedOn: "2021-12-01" };

// What has no proposal, with invented amounts.
export const answers = {
  ...{ collectsMoney: false, dressesWindows: false, drivesFar: false },
  ...{
    certificate: true,
    depositBank: "Banco de Prueba",
    payroll: 1,
    workRisk: { rate: 300, cents: 176500 },
  },
  ...{ retirementRate: 160, agreementLife: 600000, incomeTaxFrom: 350_000_000, healthInsurer: "OSECAC" },
} satisfies Partial<Contents>;

export const rowOf = <S extends SettingId>(
  setting: S,
  content: Contents[S],
  more: Partial<SettingRow> = {},
): SettingRow => ({ setting, version: 1, from: december, until: null, source: "", content, ...more });

const answerTo = (setting: SettingId): SettingRow[] => {
  const given = (answers as Partial<Contents>)[setting];
  if (given !== undefined) return [rowOf(setting, given)];
  const read = (asked: SettingId): unknown => (answers as Partial<Contents>)[asked];
  const proposal = proposeSetting(setting, { month: december, startedOn: facts.startedOn, read });
  return proposal
    ? [
        rowOf(setting, proposal.content as Contents[SettingId], {
          until: proposal.until,
          source: proposal.source,
        }),
      ]
    : [];
};

export const allRows = (Object.keys(settings) as SettingId[]).flatMap(answerTo);

// The record with some rows changed for others, or taken away.
export const recordWith = (
  rows: readonly SettingRow[] = [],
  without: readonly SettingId[] = [],
): PayrollRecord => {
  const changed = new Set([...rows.map(({ setting }) => setting), ...without]);
  return {
    employee: { startedOn: facts.startedOn, leftOn: null },
    staff: { people: [{ startedOn: facts.startedOn, leftOn: null }], openFrom: null },
    rows: [...allRows.filter(({ setting }) => !changed.has(setting)), ...rows],
    scales: [{ version: 1, content: factoryScale }],
  };
};

export const noNews: MonthNews = {
  ...{
    absences: 0,
    extraMinutes50: 0,
    extraMinutes100: 0,
    minutesAboveDay: 0,
    holidays: 0,
    holidaysOff: 0,
    vacationDays: 0,
  },
};
// December's yearly bonus does not apply, unless a test writes it.
export const noBonus = { bonus: 0 };
export const settleWith = (record: PayrollRecord, asked: Partial<AskedMonth>): SettledMonth =>
  settleMonth(record, { month: december, news: noNews, ...asked, amounts: { ...noBonus, ...asked.amounts } });
export const settle = (record: PayrollRecord, month: Month = december): SettledMonth =>
  settleMonth(record, { month, news: noNews, amounts: noBonus });
export const pendingOf = (record: PayrollRecord, month?: Month): string[] =>
  settle(record, month).pending.map(({ setting, state }) => `${setting}: ${state}`);
export const totalsIn = (record: PayrollRecord, month?: Month): ReturnType<typeof totalsOf> =>
  totalsOf(calculate(settle(record, month).facts).lines as WorkedLine[]);

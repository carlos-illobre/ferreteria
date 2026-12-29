// RF-RS-22 RF-RS-61 RF-RS-62: what has to be filled in or confirmed before a month can be approved, in the order it is asked.
import { calculate } from "./calculate";
import type { MonthFacts } from "./monthTypes";
import { readerFor, type SettingReader, type SettingState } from "./settingReader";
import { type SettingId, settingIds } from "./settings";
import type { PayrollRecord } from "./settledRows";
import { categoryFrom, scaleIn } from "./settledValues";
import { totalsOf } from "./totalsOf";
import { valueAt } from "./valueAt";

export interface PendingDatum {
  setting: SettingId | "scale";
  state: Exclude<SettingState, "confirmed">;
  // What comes proposed, to confirm it or change it; null when nobody proposes anything.
  content: unknown;
}

// Close to a base that is only proposed, or whose month nobody loaded, that base matters and has to be confirmed.
const isNearBases = (facts: MonthFacts): boolean => {
  const { lines, missing } = calculate(facts);
  if (!lines) return missing.some((id) => id === "leastBase" || id === "greatestBase");
  const { taxable, gross } = totalsOf(lines);
  const baseOf = (id: string): number => Number(valueAt(facts.values[id], facts.month)?.value);
  return taxable * 10 <= baseOf("leastBase") * 11 || gross * 10 >= baseOf("greatestBase") * 9;
};

// Some data are asked only when they are needed.
const conditions: Partial<Record<SettingId, (read: SettingReader, facts: MonthFacts) => boolean>> = {
  agreedKind: (read) => read("agreedPay").content?.as !== "none",
  collectsMoney: (read) => !categoryFrom(read).id.startsWith("cashier"),
  bases: (_, facts) => isNearBases(facts),
};

export const pendingIn = (record: PayrollRecord, facts: MonthFacts): PendingDatum[] => {
  const read = readerFor(record, facts.month);
  const { state, scale } = scaleIn(record.scales, facts.month);
  const data = settingIds.flatMap((setting): PendingDatum[] => {
    const reading = read(setting);
    if (reading.state === "confirmed" || conditions[setting]?.(read, facts) === false) return [];
    return [{ setting, state: reading.state, content: reading.content }];
  });
  return state === "confirmed" ? data : [...data, { setting: "scale", state, content: scale }];
};

// RF-RS-22 RF-RS-61 RF-RS-62: what has to be filled in or confirmed before a month can be approved, in the order it is asked.
import { calculate } from "./calculate";
import { daysWorked } from "./daysWorked";
import type { BaseRules, MonthFacts } from "./monthTypes";
import { type AgreedPart, lackedBy, usualOf } from "./agreedPart";
import { readerFor, type SettingReader, type SettingState } from "./settingReader";
import { type SettingId, settingIds } from "./settings";
import type { PayrollRecord } from "./settledRows";
import { categoryFrom, scaleIn } from "./settledValues";
import { valueAt } from "./valueAt";

interface Worked {
  facts: MonthFacts;
  agreed: AgreedPart;
}

export interface PendingDatum {
  setting: SettingId | "scale";
  state: Exclude<SettingState, "confirmed">;
  // What comes proposed, to confirm it or change it; null when nobody proposes anything.
  content: unknown;
}

type Rules = BaseRules & { days: number };

// Whether a line's base is close to a limit it has: the greatest one, by the days worked if it goes so.
const isNear = (base: number, { floor, cap, isCapByDays, days }: Rules, facts: MonthFacts): boolean => {
  const limitOf = (id: string | undefined, none: number): number =>
    valueAt(facts.values[id ?? ""], facts.month)?.value ?? none;
  const greatest = (limitOf(cap, Number.POSITIVE_INFINITY) * (isCapByDays ? days : 30)) / 30;
  return base * 10 <= limitOf(floor, 0) * 11 || base * 10 >= greatest * 9;
};

const baseIds = new Set(["leastBase", "greatestBase"]);

// Close to a base that is only proposed, or whose month nobody loaded, that base matters and has to be confirmed; also when it was
// needed to know what is added to the scale.
const isNearIn = (facts: MonthFacts): boolean => {
  const { lines, missing } = calculate(facts);
  if (missing?.some((id) => baseIds.has(id))) return true;
  const days = daysWorked(facts.month, facts.employment, facts.partialMonth);
  const bases = new Map(lines?.map(({ id, base }) => [id, base]));
  return facts.concepts.some(({ id, form }) => {
    const rules = form.type === "percent" ? form.rules : undefined;
    const base = bases.get(id);
    return rules !== undefined && base !== undefined && isNear(base, { ...rules, days }, facts);
  });
};

const isNearBases = ({ facts, agreed }: Worked): boolean =>
  lackedBy(agreed).some((id) => baseIds.has(id)) || [facts, ...usualOf(agreed)].some(isNearIn);

// Some data are asked only when they are needed.
const conditions: Partial<Record<SettingId, (read: SettingReader, worked: Worked) => boolean>> = {
  agreedKind: (read) => read("agreedPay").content?.as !== "none",
  collectsMoney: (read) => !categoryFrom(read).id.startsWith("cashier"),
  bases: (_, worked) => isNearBases(worked),
};

export const pendingIn = (record: PayrollRecord, worked: Worked): PendingDatum[] => {
  const { month } = worked.facts;
  const read = readerFor(record, month);
  const { state, scale } = scaleIn(record.scales, month);
  const data = settingIds.flatMap((setting): PendingDatum[] => {
    const reading = read(setting);
    if (reading.state === "confirmed" || conditions[setting]?.(read, worked) === false) return [];
    return [{ setting, state: reading.state, content: reading.content }];
  });
  return state === "confirmed" ? data : [...data, { setting: "scale", state, content: scale }];
};

// RF-RS-22 RF-RS-61 RF-RS-62: what has to be filled in or confirmed before a month can be approved, in the order it is asked.
import { calculate } from "./calculate";
import type { MonthFacts } from "./monthTypes";
import { type AgreedPart, lackedBy, usualOf } from "./agreedPart";
import { readerFor, type SettingReader, type SettingState } from "./settingReader";
import { type SettingId, settingIds, settings } from "./settings";
import { earlierOf, shownContent } from "./shownReading";
import type { PayrollRecord, Stay } from "./settledRows";
import { categoryFrom, scaleIn } from "./settledValues";

interface Worked {
  // The month, and the same one with only what is paid in all of them.
  facts: readonly [MonthFacts, MonthFacts];
  agreed: AgreedPart;
}

export interface PendingDatum {
  setting: SettingId | "scale";
  state: Exclude<SettingState, "confirmed">;
  // What comes proposed, to confirm it or change it; null when nobody proposes anything.
  content: unknown;
  // Of «Antigüedad desde», when they worked there before (earlierOf).
  earlier?: readonly Stay[];
}

const baseIds = new Set(["leastBase", "greatestBase"]);

// Close to a base that is only proposed, or whose month nobody loaded, that base matters and has to be confirmed; also when it was
// needed to know what is added to the scale.
const isNearIn = (facts: MonthFacts): boolean => {
  const worked = calculate(facts);
  return worked.lines ? worked.isNearLimit : worked.missing.some((id) => baseIds.has(id));
};

const isNearBases = ({ facts, agreed }: Worked): boolean =>
  lackedBy(agreed).some((id) => baseIds.has(id)) || [...facts, ...usualOf(agreed)].some(isNearIn);

// Some data are asked only when they are needed.
const conditions: Partial<Record<SettingId, (read: SettingReader, worked: Worked) => boolean>> = {
  agreedKind: (read) => read("agreedPay").content?.as !== "none",
  collectsMoney: (read) => !categoryFrom(read).id.startsWith("cashier"),
  bases: (_, worked) => isNearBases(worked),
};

export const pendingIn = (record: PayrollRecord, worked: Worked): PendingDatum[] => {
  const { month } = worked.facts[0];
  const read = readerFor(record, month);
  const { state, scale } = scaleIn(record.scales, month);
  const data = settingIds
    .filter((setting) => !settings[setting].isOptional)
    .flatMap((setting): PendingDatum[] => {
      const reading = read(setting);
      if (reading.state === "confirmed" || conditions[setting]?.(read, worked) === false) return [];
      return [
        { setting, state: reading.state, content: shownContent(reading), ...earlierOf(record, setting) },
      ];
    });
  return state === "confirmed" ? data : [...data, { setting: "scale", state, content: scale }];
};

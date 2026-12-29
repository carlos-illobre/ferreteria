// RF-RS-61 RF-RS-62: what each datum says in a month: confirmed, only proposed, or missing.
import * as v from "valibot";
import type { Month } from "./monthTypes";
import { type Contents, type SettingId, settings } from "./settings";
import { proposeSetting } from "./settingProposals";
import { type PayrollRecord, rowIn } from "./settledRows";

export type SettingState = "confirmed" | "proposed" | "missing";

export interface Reading<C> {
  state: SettingState;
  // Null only when it is missing.
  content: C | null;
  // Since when it counts, if it is confirmed.
  from: Month | null;
  until: Month | null;
  source: string;
}

export type SettingReader = <S extends SettingId>(setting: S) => Reading<Contents[S]>;

const missing: Reading<never> = { state: "missing", content: null, from: null, until: null, source: "" };

export const readerFor = ({ rows, employee }: PayrollRecord, month: Month): SettingReader => {
  const find = (setting: SettingId): Reading<unknown> => {
    const row = rowIn(rows, setting, month);
    if (row) return { ...row, state: "confirmed" };
    const asked = { month, startedOn: employee.startedOn, read: (other: SettingId) => find(other).content };
    const proposal = proposeSetting(setting, asked);
    return proposal ? { ...proposal, state: "proposed", from: null } : missing;
  };
  // Stored contents were checked when written; they are checked again so that their type is true.
  return <S extends SettingId>(setting: S): Reading<Contents[S]> => {
    const { content, ...reading } = find(setting);
    const checked = content === null ? null : (v.parse(settings[setting].schema, content) as Contents[S]);
    return { ...reading, content: checked };
  };
};

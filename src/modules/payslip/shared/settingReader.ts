// RF-RS-61 RF-RS-62: what each datum says in a month: confirmed, only proposed, or missing.
import * as v from "valibot";
import type { Month } from "./monthTypes";
import { type Contents, type SettingId, settings } from "./settings";
import { proposeSetting } from "./settingProposals";
import { type PayrollRecord, rowIn, type SettingRow } from "./settledRows";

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

// What was confirmed for something else that has changed is not confirmed any more.
const isStale = ({ setting, content }: SettingRow, read: (other: SettingId) => unknown): boolean => {
  if (setting === "contributions") {
    return (content as Contents["contributions"]).hasCertificate !== read("certificate");
  }
  const kind = content as Contents["agreedKind"];
  const isVoluntary = setting === "agreedKind" && kind.kind === "voluntary";
  return isVoluntary && JSON.stringify(kind.pay) !== JSON.stringify(read("agreedPay"));
};

export const readerFor = ({ rows, employee }: PayrollRecord, month: Month): SettingReader => {
  const find = (setting: SettingId): Reading<unknown> => {
    const row = rowIn(rows, setting, month);
    if (row && !isStale(row, (other) => find(other).content)) return { ...row, state: "confirmed" };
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

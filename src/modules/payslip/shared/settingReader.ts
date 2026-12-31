// RF-RS-61 RF-RS-62: what each datum says in a month: confirmed, only proposed, or missing.
import * as v from "valibot";
import type { Month } from "./monthTypes";
import { type Contents, type SettingId, settings } from "./settings";
import { headcountIn, isBasisGone, type ReadIn } from "./settingBasis";
import { type Proposal, type ProposalFacts, proposeSetting } from "./settingProposals";
import { type PayrollRecord, rowIn, type SettingRow } from "./settledRows";

export type SettingState = "confirmed" | "proposed" | "missing";

export interface Reading<C> {
  state: SettingState;
  // Null only when it is missing; one to be answered (isToAnswer) has what the draft is worked out with.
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

// How many people it employs, with who came and who left since it was said: to confirm it again (RF-RS-60).
const withComings = (record: PayrollRecord, { content, basis }: SettingRow, month: Month): Proposal => {
  const people = Number(content) + headcountIn(record, month) - Number(basis);
  return { content: Math.max(1, people), until: null, source: "" };
};

// What comes proposed, or what comes back to be confirmed.
const proposalFor = (
  { record, row }: { record: PayrollRecord; row: SettingRow | undefined },
  setting: SettingId,
  { month, read }: Pick<ProposalFacts, "month" | "read">,
): Proposal | null =>
  row && setting === "payroll"
    ? withComings(record, row, month)
    : proposeSetting(setting, { month, startedOn: record.employee.startedOn, read });

// RF-RS-09: of whoever is hired again, since when the years count is the accountant's to say (LCT art. 18): nothing is proposed, and no
// date is confirmed with one touch.
const isToAnswer = ({ employee }: PayrollRecord, setting: SettingId): boolean =>
  setting === "seniorityFrom" && Boolean(employee.earlier?.length);

export const readerFor = (record: PayrollRecord, month: Month): SettingReader => {
  const readIn: ReadIn = (asked) => (setting) => readerFor(record, asked)(setting).content;
  const read = (setting: SettingId): unknown => find(setting).content;
  const isConfirmed = (row: SettingRow): boolean =>
    !isBasisGone(record, row, { month, read: readIn }) && !isStale(row, read);
  const find = (setting: SettingId): Reading<unknown> => {
    const row = rowIn(record.rows, setting, month);
    if (row && isConfirmed(row)) return { ...row, state: "confirmed" };
    const proposal = proposalFor({ record, row }, setting, { month, read });
    if (!proposal) return missing;
    return { ...proposal, state: isToAnswer(record, setting) ? "missing" : "proposed", from: null };
  };
  // Stored contents were checked when written; they are checked again so that their type is true.
  return <S extends SettingId>(setting: S): Reading<Contents[S]> => {
    const { content, ...reading } = find(setting);
    const checked = content === null ? null : (v.parse(settings[setting].schema, content) as Contents[S]);
    return { ...reading, content: checked };
  };
};

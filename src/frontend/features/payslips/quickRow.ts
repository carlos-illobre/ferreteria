// RF-RS-60 RF-RS-62 RF-RS-67: what the row of a datum answered with a tap shows.
import type { SettingState } from "@modules/payslip/shared/settingReader";
import type { AskedNow, QuickAnswer } from "./createQuickAnswers";
import { monthWords } from "./monthWords";
import type { QuickDatum } from "./quickDatum";

export interface QuickRow {
  // The option picked, as its control calls it; none is "".
  value: string;
  // Still to be answered or confirmed.
  state: Exclude<SettingState, "confirmed"> | null;
  // «Vale desde diciembre de 2026»; null, while it is not answered.
  since: string | null;
  // It is stored, so its window can say another month (RF-RS-63).
  canPickMonth: boolean;
  until: string | null;
  // The box its answer opens.
  after: QuickDatum["after"];
}

export type AskedRow = AskedNow & { state: SettingState; from: string | null };

const valueOf = (content: unknown): string => (content === null ? "" : String(content));
const sinceText = (month: string | null): string | null => month && `Vale desde ${monthWords(month)}`;

const afterOf = ({ after }: QuickDatum, value: string): QuickDatum["after"] =>
  after?.isAsked?.({ "": value }) ? after : undefined;

const answered = ({ content, until }: QuickAnswer, from: string | null, quick: QuickDatum) => {
  const value = valueOf(content);
  return { value, until, state: null, since: sinceText(from), after: afterOf(quick, value) };
};

export const quickRow = (ask: AskedRow, quick: QuickDatum, answer: QuickAnswer | undefined): QuickRow => {
  if (answer) return { ...answered(answer, ask.month, quick), canPickMonth: false };
  if (ask.state === "confirmed") return { ...answered(ask, ask.from, quick), canPickMonth: true };
  const nothing = { since: null, until: null, canPickMonth: false, after: undefined };
  return { ...nothing, value: valueOf(ask.content), state: ask.state };
};

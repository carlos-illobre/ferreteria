// RF-RS-73: the data one tap answers, in their own row: a yes or no, or one of a few options. What needs an amount or a date keeps its
// window; an optional box that a «Sí» opens goes under the row.
import type { SettingId } from "@modules/payslip/shared/settings";
import { yesNo } from "@modules/ui-kit/client/ui/AnswerRow/yesNo";
import type { DatumField } from "./datumText";
import { datumTexts } from "./datumTexts";

export interface QuickDatum {
  options: { value: string; label: string }[];
  // Asked only after some answer, and never compulsory.
  after: DatumField | undefined;
}

const optionsOf = ({ kind, options }: DatumField) => (kind === "yesNo" ? yesNo.options : options);

export const quickDatum = (setting: SettingId | "scale"): QuickDatum | null => {
  const [first, ...others] = datumTexts[setting].fields;
  const options = first?.key === "" ? optionsOf(first) : undefined;
  if (!options || others.some(({ isOptional }) => !isOptional)) return null;
  return { options, after: others[0] };
};

export const quickContent = (value: string): unknown => yesNo.read(value) ?? value;

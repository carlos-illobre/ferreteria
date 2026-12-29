// RF-RS-67: the data one tap answers, in their own row: a yes or no, or one of a few options. What needs an amount or a date keeps its
// window; an optional box that a «Sí» opens goes under the row.
import type { SettingId } from "@modules/payslip/shared/settings";
import type { DatumField } from "./datumText";
import { datumTexts } from "./datumTexts";

export interface QuickDatum {
  options: { value: string; label: string }[];
  // They fit next to the name; longer ones go under it.
  isShort: boolean;
  // Asked only after some answer, and never compulsory.
  after: DatumField | undefined;
}

const yesNo = [
  { value: "true", label: "Sí" },
  { value: "false", label: "No" },
];
const longest = 12;

const optionsOf = ({ kind, options }: DatumField) => (kind === "yesNo" ? yesNo : options);

export const quickDatum = (setting: SettingId | "scale"): QuickDatum | null => {
  const [first, ...others] = datumTexts[setting].fields;
  const options = first?.key === "" ? optionsOf(first) : undefined;
  if (!options || others.some(({ isOptional }) => !isOptional)) return null;
  return { options, isShort: options.every(({ label }) => label.length <= longest), after: others[0] };
};

export const quickContent = (value: string): unknown =>
  value === "true" || value === "false" ? value === "true" : value;

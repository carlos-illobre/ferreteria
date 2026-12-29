// RF-RS-60 RF-RS-61: the words of every datum the accountant fills in.
import type { SettingId } from "@modules/payslip/shared/settings";
import { agreementTexts } from "./agreementTexts";
import { businessTexts } from "./businessTexts";
import { choiceTexts } from "./choiceTexts";
import type { DatumText } from "./datumText";
import { employeeTexts } from "./employeeTexts";

export const datumTexts: Readonly<Record<SettingId | "scale", DatumText>> = {
  ...{ ...employeeTexts, ...businessTexts, ...choiceTexts, ...agreementTexts },
};

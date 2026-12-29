// RF-RS-61: what a datum says, in the words of the screens.
import type { SettingId } from "@modules/payslip/shared/settings";
import type { Said } from "./datumText";
import { datumTexts } from "./datumTexts";

export const sayDatum = (setting: SettingId | "scale", said: Said): string => datumTexts[setting].say(said);

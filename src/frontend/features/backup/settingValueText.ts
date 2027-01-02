// RF-CF-04 RF-CF-34: a value of a setting of the copies as it is said: «2 horas», «10 %», «Sí».
import { countText } from "@modules/es-ar/shared/countText";
import type { BackupSettingUnit } from "@shared/backup/backupSettings";
import type { BackupSettingShown } from "@shared/backup/types";
import { backupUnitTexts } from "./backupSettingLooks";

const singular: Partial<Record<BackupSettingUnit, string>> = {
  hours: "hora",
  days: "día",
  years: "año",
  copies: "copia",
};

// text: as typed, also one that is not a number.
export const settingValueText = (setting: BackupSettingShown, text: string): string => {
  const { unit } = setting;
  if (unit === "switch") return text === "1" ? "Sí" : "No";
  const one = singular[unit];
  return one && Number(text) === 1 ? countText(1, one) : `${text} ${backupUnitTexts[unit]}`;
};

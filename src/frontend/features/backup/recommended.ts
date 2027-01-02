// RF-CF-34: what «Volver a los valores recomendados» would change in the form: the recommended value of each setting is its initial one
// (@shared/backup/backupSettings), the one place where they live.
import { backupSettingNames, type NamedBackupSettingId } from "@shared/backup/backupSettingNames";
import type { BackupSettingShown } from "@shared/backup/types";
import type { Backup } from "./createBackup";
import { settingValueText } from "./settingValueText";

export interface RecommendedChange {
  setting: BackupSettingShown;
  name: string;
  from: string;
  to: string;
}

export const recommendedChanges = ({ data, typed }: Pick<Backup, "data" | "typed">): RecommendedChange[] =>
  data.value.settings.flatMap((setting) => {
    const text = String(typed.value[setting.id]).trim();
    const initial = String(setting.initial);
    if (text === initial) return [];
    const from = text === "" ? "vacío" : settingValueText(setting, text);
    const name = backupSettingNames[setting.id as NamedBackupSettingId];
    return [{ setting, name, from, to: settingValueText(setting, initial) }];
  });

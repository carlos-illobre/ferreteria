// The settings of «Copias de seguridad» (RF-CF-04, ADR-0048 §8, CU-20 «cambiar los ajustes»): the ones with a field
// here (backupSettingNames), each with its value in use, its initial value and its range in this server's
// environment («Entre 1 y 8 · Inicial 2»).
import type { BackupEnvironment } from "@shared/backup/backupEnvironment";
import { backupSettingNames, type NamedBackupSettingId } from "@shared/backup/backupSettingNames";
import { backupSettings, type BackupSettingValues } from "@shared/backup/backupSettings";
import { backupSettingRange, backupSettingValues } from "@shared/backup/backupSettingValue";
import type { BackupSettingShown } from "@shared/backup/types";

const named = Object.keys(backupSettingNames) as NamedBackupSettingId[];

export const settingsShown = (
  values: BackupSettingValues,
  environment: BackupEnvironment,
): BackupSettingShown[] => {
  const initials = backupSettingValues({}, environment);
  return named.map((id) => ({
    id,
    unit: backupSettings[id].unit,
    value: values[id],
    initial: initials[id],
    ...backupSettingRange(id, environment),
  }));
};

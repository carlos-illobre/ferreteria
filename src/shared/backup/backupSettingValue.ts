// The value and the range of a backup setting in one environment (RF-CF-04, ADR-0048 §8): the screen shows the range
// («Entre 1 y 8») and the server checks it again before saving; a stored value outside the range (the limits
// changed by PR after it was saved) counts as the nearest limit.
import type { BackupEnvironment } from "./backupEnvironment";
import {
  backupSettings,
  type BackupSettingDeclaration,
  type BackupSettingId,
  type BackupSettingValues,
} from "./backupSettings";

const inEnvironment = (
  value: number | Readonly<Record<BackupEnvironment, number>>,
  environment: BackupEnvironment,
): number => (typeof value === "number" ? value : value[environment]);

const declarationOf = (id: BackupSettingId): BackupSettingDeclaration => backupSettings[id];

export const backupSettingRange = (
  id: BackupSettingId,
  environment: BackupEnvironment,
): { min: number; max: number } => {
  const { min, max } = declarationOf(id);
  return { min: inEnvironment(min, environment), max };
};

// Whole numbers only: every setting counts hours, minutes, copies, years, % or yes and no.
export const isBackupSettingInRange = (
  id: BackupSettingId,
  value: number,
  environment: BackupEnvironment,
): boolean => {
  const { min, max } = backupSettingRange(id, environment);
  return Number.isInteger(value) && value >= min && value <= max;
};

// Every setting: the stored one (in its own unit) kept within its range, or the initial one of the environment.
export const backupSettingValues = (
  stored: Partial<Record<string, number>>,
  environment: BackupEnvironment,
): BackupSettingValues => {
  const ids = Object.keys(backupSettings) as BackupSettingId[];
  const values = ids.map((id) => {
    const { min, max } = backupSettingRange(id, environment);
    const value = stored[id] ?? inEnvironment(declarationOf(id).initial, environment);
    return [id, Math.min(max, Math.max(min, Math.round(value)))];
  });
  return Object.fromEntries(values) as BackupSettingValues;
};

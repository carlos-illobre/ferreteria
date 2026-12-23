// The contract of Copias de seguridad (CU-20, RF-CF-04, ADR-0048 §8, ADR-0028 §3): what the client sends, checked by
// the server. Connecting, disconnecting and «Hacer una copia ahora» send no body.
import * as v from "valibot";
import { backupEnvironments } from "./backupEnvironment";
import { backupSettings, type BackupSettingId } from "./backupSettings";
import { isBackupSettingInRange } from "./backupSettingValue";

const settingIds = Object.keys(backupSettings) as BackupSettingId[];

// Within the range of some environment; the server checks the range of its own before saving.
const isInSomeRange = ([id, value]: [string, number]): boolean =>
  backupEnvironments.some((environment) => isBackupSettingInRange(id as BackupSettingId, value, environment));

// RF-CF-04: the settings changed, by id, in their own unit (1 or 0 for a switch).
export const saveBackupSettingsSchema = v.object({
  values: v.pipe(
    v.record(v.picklist(settingIds), v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(600))),
    v.check((values) => Object.entries(values).every(isInSomeRange)),
  ),
});

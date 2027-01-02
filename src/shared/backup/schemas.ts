// The contract of Copias de seguridad (CU-20, RF-CF-04, ADR-0048 §8, ADR-0028 §3): what the client sends, checked by
// the server. Connecting and «Hacer una copia ahora» send no body.
import * as v from "valibot";
import { driveSlots } from "./driveSlots";
import { backupEnvironments } from "./backupEnvironment";
import { backupSettings, type BackupSettingId } from "./backupSettings";
import { isBackupSettingInRange } from "./backupSettingValue";
import { recoverWord } from "./recoverWord";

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

// RF-CF-33: the copy to recover, by its file name; and, to put it in place, the word written by hand.
const recoverId = v.pipe(v.string(), v.maxLength(200), v.regex(/^[\w.-]+$/));
export const prepareRecoverSchema = v.object({ id: recoverId });
export const deleteBeforeSchema = v.object({ id: recoverId });
export const confirmRecoverSchema = v.object({ id: recoverId, word: v.literal(recoverWord) });

// RF-CF-31: which Google Drive; none, the first one (a screen of before several).
export const disconnectDriveSchema = v.object({ drive: v.optional(v.picklist(driveSlots), 1) });

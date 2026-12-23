// CU-20 «cambiar los ajustes» (RF-CF-04, ADR-0048 §8 and §11.10): the settings of the copies, saved for everyone in
// param (only what differs from the initial value of this server's environment stays), each checked against its
// range here. Every real change leaves the notice with who, the value before and after, for whoever holds
// backups.manage; once saved, the copies' timer arms again with them. Only the settings with a field here.
import type { Context } from "hono";
import type { Kysely } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { BackupEnvironment } from "@shared/backup/backupEnvironment";
import { backupSettingNames, type NamedBackupSettingId } from "@shared/backup/backupSettingNames";
import {
  backupSettings,
  type BackupSettingId,
  type BackupSettingValues,
} from "@shared/backup/backupSettings";
import { backupSettingValues, isBackupSettingInRange } from "@shared/backup/backupSettingValue";
import type { BackupData, SaveBackupSettings } from "@shared/backup/types";
import { toE4 } from "@shared/units/toE4";
import type { AppEnv } from "@backend/app/appEnv";
import { openNotice } from "@backend/app/openNotice";
import { personName } from "@backend/app/personName";
import type { Database } from "@backend/db/schema";
import { configuredBackups } from "./backupConfig";
import { backupOf } from "./backupOf";
import { backupTimer } from "./backupTimer";
import { readBackupSettings } from "./readBackupSettings";

type Changes = [NamedBackupSettingId, number][];

const unitWords = {
  hours: ["hora", "horas"],
  minutes: ["minuto", "minutos"],
  seconds: ["segundo", "segundos"],
  days: ["día", "días"],
  years: ["año", "años"],
  copies: ["copia", "copias"],
  percent: ["%", "%"],
  times: ["vez", "veces"],
  mebibytes: ["MiB", "MiB"],
} as const;

// As the notice says a value: «2 horas», «sí».
const valueText = (id: BackupSettingId, value: number): string => {
  const { unit } = backupSettings[id];
  if (unit === "switch") return value === 1 ? "sí" : "no";
  const [one, many] = unitWords[unit];
  return `${value} ${value === 1 ? one : many}`;
};

const checked = (values: SaveBackupSettings["values"], environment: BackupEnvironment): Changes => {
  const changes = Object.entries(values) as [BackupSettingId, number][];
  for (const [id, value] of changes) {
    if (!(id in backupSettingNames) || !isBackupSettingInRange(id, value, environment))
      throw new ApiError(
        400,
        "setting_out_of_range",
        `The setting ${id} is not one of the screen or out of range.`,
      );
  }
  return changes as Changes;
};

interface Saving {
  trx: Kysely<Database>;
  initials: BackupSettingValues;
  now: Date;
}

const store = async ({ trx, initials, now }: Saving, [id, value]: Changes[number]): Promise<void> => {
  if (value === initials[id]) {
    await trx.deleteFrom("param").where("id", "=", id).execute();
    return;
  }
  const row = { value_e4: toE4(value), updated_at: now.toISOString() };
  await trx
    .insertInto("param")
    .values({ id, ...row })
    .onConflict((conflict) => conflict.column("id").doUpdateSet(row))
    .execute();
};

export const saveBackupSettings = async (
  c: Context<AppEnv>,
  { values }: SaveBackupSettings,
): Promise<BackupData> => {
  const { environment } = configuredBackups(process.env);
  const changes = checked(values, environment);
  const now = c.var.clock();
  await c.var.db.transaction().execute(async (trx) => {
    const before = await readBackupSettings(trx, environment);
    const who = await personName(trx, c.var.session.userId);
    const saving = { trx, initials: backupSettingValues({}, environment), now };
    for (const [id, value] of changes.filter(([id, value]) => value !== before[id])) {
      await store(saving, [id, value]);
      const params = {
        who,
        setting: backupSettingNames[id],
        before: valueText(id, before[id]),
        after: valueText(id, value),
      };
      await openNotice(trx, { kind: "backupSettingChanged", params, now });
    }
  });
  void backupTimer.rearm();
  return backupOf(c);
};

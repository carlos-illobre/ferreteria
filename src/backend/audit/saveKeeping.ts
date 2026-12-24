// RF-AU-15, RF-AU-16, ADR-0050 §7: how long the activity is kept and how often it is checked, saved for everyone,
// only with «Actividad» and once the person confirmed who acts (the permission asks it). Each number within the range
// of the security file. Raising the years applies at once (and drops a lowering that waited); lowering them keeps the
// years in force for loweringDays and leaves the notice for everyone who holds audit.manage. The route records it.
import type { Context } from "hono";
import type { Kysely } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import { isAuditSettingInRange, loweringDays, type AuditSettingId } from "@shared/audit/auditSettings";
import type { AuditKeeping, AuditKeepingChange } from "@shared/audit/keepingTypes";
import { toE4 } from "@shared/units/toE4";
import type { AppEnv } from "@backend/app/appEnv";
import { openNotice } from "@backend/app/openNotice";
import type { Database } from "@backend/db/schema";
import { auditKeepingOf, keepingParams, keepingState } from "@backend/app/auditKeeping";
import { dayWords } from "@backend/app/dayWords";

const dayMs = 24 * 60 * 60 * 1000;

interface Put {
  id: string;
  value: number;
  now: Date;
}

const put = async (trx: Kysely<Database>, { id, value, now }: Put): Promise<void> => {
  const row = { value_e4: toE4(value), updated_at: now.toISOString() };
  await trx
    .insertInto("param")
    .values({ id, ...row })
    .onConflict((conflict) => conflict.column("id").doUpdateSet(row))
    .execute();
};

const checked = (change: AuditKeepingChange): void => {
  for (const [id, value] of Object.entries(change) as [AuditSettingId, number | undefined][])
    if (value !== undefined && !isAuditSettingInRange(id, value))
      throw new ApiError(400, "setting_out_of_range", `The setting ${id} is out of range.`);
};

// Raised or equal: in force now, nothing waits. Lowered: the years in force stay until loweringDays from now.
const saveYears = async (trx: Kysely<Database>, years: number, now: Date): Promise<void> => {
  const { inForce, years: saved } = await keepingState(trx, now);
  if (years === saved) return;
  await put(trx, { id: keepingParams.years, value: years, now });
  if (years >= inForce) {
    await trx.deleteFrom("param").where("id", "=", keepingParams.yearsBefore).execute();
    return;
  }
  await put(trx, { id: keepingParams.yearsBefore, value: inForce, now });
  const since = dayWords(new Date(now.getTime() + loweringDays * dayMs), now);
  await openNotice(trx, {
    kind: "auditKeepingLowered",
    params: { before: inForce, after: years, since },
    now,
  });
};

export const saveKeeping = async (c: Context<AppEnv>, change: AuditKeepingChange): Promise<AuditKeeping> => {
  checked(change);
  const now = c.var.clock();
  await c.var.db.transaction().execute(async (trx) => {
    if (change.years !== undefined) await saveYears(trx, change.years, now);
    if (change.checkDays !== undefined)
      await put(trx, { id: keepingParams.checkDays, value: change.checkDays, now });
  });
  return auditKeepingOf(c.var.db, now);
};

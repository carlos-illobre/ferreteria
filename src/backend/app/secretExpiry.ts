// RF-CF-27, ADR-0049 §3.7: the day a service's key expires (never the key) and its notices to whoever holds
// secrets.manage: once from secretExpiryNoticeDays.first days before, again from .last, and once past. They only show
// at the top of Claves de servicios, so each is left when that screen is read: nobody misses one for not looking on
// the day. A new day (the key replaced or deleted) takes the notices of the old one away.
import type { Kysely } from "kysely";
import { shopTime } from "@shared/shopHours/shopTime";
import type { SecretId } from "@shared/secrets/secretCatalog";
import type { SecretExpiry } from "@shared/secrets/types";
import { securityLimits } from "@shared/security/securityLimits";
import type { Database } from "@backend/db/schema";
import { openNotice } from "./openNotice";

const DAY_MS = 86_400_000;

const stageOf = (expiresAt: string, now: Date): SecretExpiry["stage"] => {
  const days = (Date.parse(expiresAt) - now.getTime()) / DAY_MS;
  const { first, last } = securityLimits.secretExpiryNoticeDays;
  if (days <= 0) return "past";
  if (days <= last) return "last";
  return days <= first ? "soon" : "far";
};

const dropNotices = async (db: Kysely<Database>, id: SecretId): Promise<void> => {
  await db
    .deleteFrom("permission_notice")
    .where("kind", "in", ["secretExpiring", "secretExpired"])
    .where("params", "like", `%"${id}"%`)
    .execute();
};

const rowOf = (db: Kysely<Database>, id: SecretId) =>
  db.selectFrom("secret_expiry").selectAll().where("id", "=", id).executeTakeFirst();

// The day of the key now in use; null, not known or it does not expire.
export const saveSecretExpiry = async (
  db: Kysely<Database>,
  id: SecretId,
  expiresAt: string | null,
): Promise<void> => {
  if ((await rowOf(db, id))?.expires_at === expiresAt) return;
  await dropNotices(db, id);
  await db.deleteFrom("secret_expiry").where("id", "=", id).execute();
  if (expiresAt)
    await db.insertInto("secret_expiry").values({ id, expires_at: expiresAt, told_stage: "far" }).execute();
};

// The day as the screen shows it, leaving the notice of its stage the first time it is read in it.
export const secretExpiryOf = (
  db: Kysely<Database>,
  id: SecretId,
  now: Date,
): Promise<SecretExpiry | undefined> =>
  db.transaction().execute(async (trx) => {
    const row = await rowOf(trx, id);
    if (!row) return undefined;
    const at = row.expires_at;
    const stage = stageOf(at, now);
    if (stage !== "far" && stage !== row.told_stage) {
      await dropNotices(trx, id);
      await trx.updateTable("secret_expiry").set({ told_stage: stage }).where("id", "=", id).execute();
      const params = { secret: id, day: shopTime.dayOf(new Date(at)) };
      await openNotice(trx, { kind: stage === "past" ? "secretExpired" : "secretExpiring", params, now });
    }
    return { at, stage };
  });

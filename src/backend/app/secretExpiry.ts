// RF-CF-27, ADR-0049 §3.7: the day a service's key expires (never the key) and its anomaly in Anomalías, for whoever holds
// secrets.manage: one from secretExpiryNoticeDays.first days before, another from .last and another once past, each closing the
// one before. A new day (the key replaced or deleted) closes the ones of the old one.
import type { Kysely } from "kysely";
import { secretCatalog, type SecretId } from "@shared/secrets/secretCatalog";
import type { SecretExpiry } from "@shared/secrets/types";
import { securityLimits } from "@shared/security/securityLimits";
import { shopTime } from "@shared/shopHours/shopTime";
import type { Database } from "@backend/db/schema";
import { closeAnomaly } from "./closeAnomaly";
import { newId } from "./newId";
import { openAnomaly } from "./openAnomaly";

const DAY_MS = 86_400_000;
const type = "keyExpiring";

const stageOf = (expiresAt: string, now: Date): SecretExpiry["stage"] => {
  const days = (Date.parse(expiresAt) - now.getTime()) / DAY_MS;
  const { first, last } = securityLimits.secretExpiryNoticeDays;
  if (days <= 0) return "past";
  if (days <= last) return "last";
  return days <= first ? "soon" : "far";
};

const rowOf = (db: Kysely<Database>, id: SecretId) =>
  db.selectFrom("secret_expiry").selectAll().where("id", "=", id).executeTakeFirst();

// The day as the screen shows it, and how near it is.
export const secretExpiryOf = async (
  db: Kysely<Database>,
  id: SecretId,
  now: Date,
): Promise<SecretExpiry | undefined> => {
  const row = await rowOf(db, id);
  return row && { at: row.expires_at, stage: stageOf(row.expires_at, now) };
};

// The open ones of this key whose case is not the one kept. Read from Anomalías itself: a database restored brings them without the day.
const closeOthers = async (
  db: Kysely<Database>,
  { id, kept, now }: { id: SecretId; kept: string; now: Date },
): Promise<void> => {
  const open = await db
    .selectFrom("anomaly")
    .select("key")
    .where("type", "=", type)
    .where("origin_id", "=", id)
    .where("closed_at", "is", null)
    .execute();
  const keys = open.map(({ key }) => key.slice(type.length + 1)).filter((key) => key !== kept);
  for (const key of keys) await closeAnomaly(db, { type, key, now });
};

// The anomaly of the day's stage, once; far from it, none.
export const openSecretExpiring = async (db: Kysely<Database>, id: SecretId, now: Date): Promise<void> => {
  const row = await rowOf(db, id);
  const stage = row ? stageOf(row.expires_at, now) : "far";
  const kept = row ? `${id}:${row.case_id}:${row.expires_at}:${stage}` : "";
  await closeOthers(db, { id, kept, now });
  if (!row || stage === "far") return;
  const day = shopTime.dayOf(new Date(row.expires_at));
  await openAnomaly(db, {
    type,
    key: kept,
    subject: secretCatalog[id].name,
    data: { secret: id, day, isPast: stage === "past" },
    originId: id,
    userId: null,
    now,
  });
};

// The day of the key now in use; null, it has none or there is no key.
export const saveSecretExpiry = async (
  db: Kysely<Database>,
  { id, expiresAt, now }: { id: SecretId; expiresAt: string | null; now: Date },
): Promise<void> => {
  if ((await rowOf(db, id))?.expires_at !== expiresAt) {
    await db.deleteFrom("secret_expiry").where("id", "=", id).execute();
    if (expiresAt)
      await db
        .insertInto("secret_expiry")
        .values({ id, expires_at: expiresAt, case_id: newId(now) })
        .execute();
  }
  await openSecretExpiring(db, id, now);
};

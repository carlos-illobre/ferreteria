// RF-RS-46 RF-RS-67 ADR-0063 §1: whether whoever showed the QR could still show it: the same session, not over nor locked, and «Emitir recibos de sueldo». Read inside the write that
// links the phone, so nothing changes in between.
import type { Kysely } from "kysely";
import { accessSetup } from "@backend/app/access";
import type { Database } from "@backend/db/schema";
import { permissionsOf } from "@modules/access/server/permissionsOf";
import type { Linking } from "./phoneLinkings";

export const mayStillLink = async (
  db: Kysely<Database>,
  { asker, sessionHash }: Pick<Linking, "asker" | "sessionHash">,
  now: string,
): Promise<boolean> => {
  const session = await db
    .selectFrom("session")
    .select("user_id")
    .where("token_hash", "=", sessionHash)
    .where("expires_at", ">", now)
    .where("unlocked_until", ">", now)
    .executeTakeFirst();
  if (!session) return false;
  return (await permissionsOf(db, asker.userId, accessSetup)).has("payroll.issue");
};

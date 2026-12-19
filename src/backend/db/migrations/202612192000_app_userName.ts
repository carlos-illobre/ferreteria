// RF-US-28, ADR-0047 §3: the name of each account's Google profile, kept at every sign-in with Google, so the
// notices «sin permiso» name who can give a role, never by email. A nullable column: it adds (ADR-0021 §3); null
// until the account signs in with Google.
import type { Kysely } from "kysely";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema.alterTable("authorized_user").addColumn("name", "text").execute();
};

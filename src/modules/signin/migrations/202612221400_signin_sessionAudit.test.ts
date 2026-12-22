// What the audit reads of a session (ADR-0050 §4, ADR-0053 §8): the two columns add to the sessions table and keep
// its rows, which have neither.
import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect, sql } from "kysely";
import { expect, it } from "vitest";
import type { SigninTables } from "../server/tables";
import { up as createSessions } from "./202612221200_signin_sessions";
import { up } from "./202612221400_signin_sessionAudit";

it("ADR-0050 §4: a session gets its ref and how it confirmed; the sessions there keep null", async () => {
  const db = new Kysely<SigninTables>({ dialect: new SqliteDialect({ database: new Sqlite(":memory:") }) });
  await createSessions(db as Kysely<unknown>, sql`strict`);
  const now = "2026-12-16T15:00:00.000Z";
  const session = {
    user_id: "u1",
    device: "phone" as const,
    expires_at: now,
    unlocked_until: now,
    created_at: now,
  };
  await db
    .insertInto("session")
    .values({ ...session, token_hash: "h1", confirmed_until: null } as never)
    .execute();
  await up(db as Kysely<unknown>);
  expect(await db.selectFrom("session").select(["token_hash", "ref", "confirmed_with"]).execute()).toEqual([
    { token_hash: "h1", ref: null, confirmed_with: null },
  ]);
});

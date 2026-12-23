// The module's migration on its own (ADR-0053 §5): on an empty database it creates the sessions and the passkeys,
// strict, with their indexes and no foreign key; run where they already exist it changes nothing.
import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect, sql } from "kysely";
import { describe, expect, it } from "vitest";
import type { SigninTables } from "../server/tables";
import { up } from "./202612221200_signin_sessions";

const emptyDatabase = (): Kysely<SigninTables> =>
  new Kysely({ dialect: new SqliteDialect({ database: new Sqlite(":memory:") }) });

const now = "2026-12-16T15:00:00.000Z";
const session = {
  token_hash: "h1",
  user_id: "u1",
  device: "phone" as const,
  expires_at: now,
  unlocked_until: now,
  created_at: now,
  confirmed_until: null,
};

describe("signin sessions migration", () => {
  it("ADR-0053 §5: an empty database gets both tables, indexed by user_id, without a foreign key", async () => {
    const db = emptyDatabase();
    await up(db as Kysely<unknown>, sql`strict`);
    const tables = await db.introspection.getTables();
    expect(tables.map(({ name }) => name).sort()).toEqual(["passkey", "session"]);
    const { rows: indexes } = await sql<{
      name: string;
    }>`select name from sqlite_master where type = 'index' and name not like 'sqlite_%' order by name`.execute(
      db,
    );
    expect(indexes).toEqual([{ name: "passkey_user_id" }, { name: "session_user_id" }]);
    const { rows: keys } =
      await sql`select * from pragma_foreign_key_list('session') union all select * from pragma_foreign_key_list('passkey')`.execute(
        db,
      );
    expect(keys).toEqual([]);
    await db.insertInto("session").values(session).execute();
    const wrong = {
      id: "k1",
      user_id: "u1",
      public_key: "key",
      counter: "one" as unknown as number,
      transports: "[]",
      created_at: now,
    };
    await expect(db.insertInto("passkey").values(wrong).execute()).rejects.toThrow(/cannot store TEXT/);
  });

  it("ADR-0053 §5: where the tables already exist it changes nothing and keeps the rows", async () => {
    const db = emptyDatabase();
    await up(db as Kysely<unknown>, sql`strict`);
    await db.insertInto("session").values(session).execute();
    await up(db as Kysely<unknown>, sql`strict`);
    expect(await db.selectFrom("session").selectAll().execute()).toEqual([session]);
  });
});

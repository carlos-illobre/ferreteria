// The tables of the sign-in module (ADR-0053 §5) against the database the app's migrator leaves, its migration on
// Ferrebress's database, where the tables already exist, and the foreign key Ferrebress keeps on them.
import { describe, expect, it } from "vitest";
import { columnKinds, type ColumnKinds } from "../columnKinds";
import type { SigninTables } from "@modules/signin/server/tables";
import { openDatabase } from "../dialect";
import { migrate } from "../migrate";
import { migrationFiles } from "../migrationFiles";

const expected: ColumnKinds<SigninTables> = {
  session: {
    token_hash: "text",
    user_id: "text",
    device: "text",
    expires_at: "text",
    unlocked_until: "text",
    created_at: "text",
    confirmed_until: "text null",
    ref: "text null",
    confirmed_with: "text null",
  },
  passkey: {
    id: "text",
    user_id: "text",
    public_key: "text",
    counter: "integer",
    transports: "text",
    created_at: "text",
  },
};

const signinMigration = "202612221200_signin_sessions";

describe("sign-in tables", () => {
  it("ADR-0022 §6: the sign-in tables match the database the migrations leave", async () => {
    expect(await columnKinds(Object.keys(expected))).toEqual(expected);
  });

  it("ADR-0053 §5: on Ferrebress's database the module's migration changes no table and keeps the rows", async () => {
    const db = openDatabase(":memory:");
    expect(Object.keys(migrationFiles)).toContain(signinMigration);
    const ferrebress = Object.fromEntries(
      Object.entries(migrationFiles).filter(([name]) => name !== signinMigration),
    );
    await migrate(db, ferrebress);
    const now = "2026-12-16T15:00:00.000Z";
    await db
      .insertInto("authorized_user")
      .values({ id: "u1", email: "usuario1@ejemplo.com", created_at: now })
      .execute();
    const session = {
      user_id: "u1",
      device: "phone" as const,
      expires_at: now,
      unlocked_until: now,
      created_at: now,
    };
    await db
      .insertInto("session")
      .values({ ...session, token_hash: "h1" })
      .execute();
    const before = await db.introspection.getTables();
    await migrate(db, migrationFiles);
    expect(await db.introspection.getTables()).toEqual(before);
    expect(await db.selectFrom("session").select("token_hash").execute()).toEqual([{ token_hash: "h1" }]);
  });

  it("ADR-0031 §5: removing a user removes its passkeys", async () => {
    const db = openDatabase(":memory:");
    await migrate(db, migrationFiles);
    const now = "2026-12-16T15:00:00.000Z";
    await db
      .insertInto("authorized_user")
      .values({ id: "u1", email: "usuario1@ejemplo.com", created_at: now })
      .execute();
    const passkey = {
      id: "k1",
      user_id: "u1",
      public_key: "key",
      counter: 0,
      transports: "[]",
      created_at: now,
    };
    await db.insertInto("passkey").values(passkey).execute();
    await db.deleteFrom("authorized_user").where("id", "=", "u1").execute();
    expect(await db.selectFrom("passkey").selectAll().execute()).toEqual([]);
  });
});

// The tables of the sign-in module (ADR-0053 §5) against the database the app's migrator leaves, and its migration
// on Ferrebress's database, where the tables already exist.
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
});

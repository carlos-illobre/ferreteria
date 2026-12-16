// The tables of Ingreso against the database the migrations leave (ADR-0022 §6).
import { expect, it } from "vitest";
import { columnKinds, type ColumnKinds } from "../columnKinds";
import { openDatabase } from "../dialect";
import { migrate } from "../migrate";
import { migrationFiles } from "../migrationFiles";
import type { LoginTables } from "./login";

const expected: ColumnKinds<LoginTables> = {
  passkey: {
    id: "text",
    user_id: "text",
    public_key: "text",
    counter: "integer",
    transports: "text",
    created_at: "text",
  },
  login_code: {
    id: "text",
    secret_hash: "text",
    user_id: "text null",
    expires_at: "text",
    created_at: "text",
  },
};

it("ADR-0022 §6: the tables of Ingreso match the database the migrations leave", async () => {
  expect(await columnKinds(Object.keys(expected))).toEqual(expected);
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

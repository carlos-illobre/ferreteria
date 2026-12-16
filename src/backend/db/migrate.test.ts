// Database tests (ADR-0046): every migration on an empty database, the hand-written types against the schema
// they leave, and a failed start that leaves nothing behind.
import { describe, expect, it } from "vitest";
import type { Kysely } from "kysely";
import { openDatabase } from "./dialect";
import { migrate } from "./migrate";
import { migrationFiles } from "./migrationFiles";
import type { Database } from "./schema";

// What each column must be, derived from the types: a column whose type changes and whose migration does not
// (or the other way around) fails here.
type ColumnKind<Value> = Value extends number | null ? "integer" : "text";
type Columns = {
  [Table in keyof Database]: {
    [Column in keyof Database[Table]]-?: null extends Database[Table][Column]
      ? `${ColumnKind<Database[Table][Column]>} null`
      : ColumnKind<Database[Table][Column]>;
  };
};

const expected: Columns = {
  authorized_user: { id: "text", email: "text", created_at: "text" },
  session: {
    token_hash: "text",
    user_id: "text",
    device: "text",
    expires_at: "text",
    unlocked_until: "text",
    created_at: "text",
  },
  idempotency: {
    user_id: "text",
    key: "text",
    status: "integer null",
    body: "text null",
    created_at: "text",
  },
  daily_run: { day: "text", started_at: "text" },
};

const migrated = async (): Promise<Kysely<Database>> => {
  const db = openDatabase(":memory:");
  await migrate(db, migrationFiles);
  return db;
};

describe("migrations", () => {
  it("ADR-0022 §6: the table types match the database the migrations leave", async () => {
    const db = await migrated();
    const tables = await db.introspection.getTables();
    const actual = Object.fromEntries(
      tables.map((table) => [
        table.name,
        Object.fromEntries(
          table.columns.map((column) => [
            column.name,
            `${column.dataType.toLowerCase()}${column.isNullable ? " null" : ""}`,
          ]),
        ),
      ]),
    );
    expect(actual).toEqual(expected);
  });

  it("ADR-0041 §2: running them again on a migrated database changes nothing", async () => {
    const db = await migrated();
    await expect(migrate(db, migrationFiles)).resolves.toBeUndefined();
  });

  it("ADR-0041 §2: a failing migration stops the start and leaves none of the pending ones", async () => {
    const db = openDatabase(":memory:");
    const failing = {
      "202612160000_probe_first": {
        up: async (probe: Kysely<unknown>) => {
          await probe.schema.createTable("probe").addColumn("id", "text").execute();
        },
      },
      "202612160001_probe_broken": {
        up: async () => {
          throw new Error("broken migration");
        },
      },
    };
    await expect(migrate(db, failing)).rejects.toThrow("broken migration");
    expect(await db.introspection.getTables()).toEqual([]);
  });

  it("ADR-0022 §3: tables are STRICT: a value of the wrong type is rejected, as in PostgreSQL", async () => {
    const db = await migrated();
    const now = "2026-12-16T15:00:00.000Z";
    await db
      .insertInto("authorized_user")
      .values({ id: "u1", email: "user@example.com", created_at: now })
      .execute();
    const wrong = {
      user_id: "u1",
      key: "k1",
      status: "ok" as unknown as number,
      body: null,
      created_at: now,
    };
    await expect(db.insertInto("idempotency").values(wrong).execute()).rejects.toThrow(/cannot store TEXT/);
  });

  it("ADR-0031 §5: removing an authorized email removes its sessions", async () => {
    const db = await migrated();
    const now = "2026-12-16T15:00:00.000Z";
    await db
      .insertInto("authorized_user")
      .values({ id: "u1", email: "user@example.com", created_at: now })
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
    await db.deleteFrom("authorized_user").where("id", "=", "u1").execute();
    expect(await db.selectFrom("session").selectAll().execute()).toEqual([]);
  });
});

// Database tests (ADR-0046): every migration on an empty database, the hand-written types against the schema
// they leave, and a failed start that leaves nothing behind.
import { describe, expect, it } from "vitest";
import type { Kysely } from "kysely";
import { openDatabase } from "./dialect";
import { migrate } from "./migrate";
import { migrationFiles } from "./migrationFiles";
import type { Database } from "./schema";
import { tables } from "./tableListFixtures";

const migrated = async (): Promise<Kysely<Database>> => {
  const db = openDatabase(":memory:");
  await migrate(db, migrationFiles);
  return db;
};

const now = "2026-12-16T15:00:00.000Z";
const addUser = async (db: Kysely<Database>): Promise<void> => {
  const user = { id: "u1", email: "user@example.com", created_at: now };
  await db.insertInto("authorized_user").values(user).execute();
};

describe("migrations", () => {
  it("ADR-0022 §6: the migrations leave exactly the tables and views the types declare", async () => {
    const db = await migrated();
    const names = (await db.introspection.getTables()).map(({ name }) => name);
    expect(names.sort()).toEqual(Object.keys(tables).sort());
  });

  it("ADR-0041 §2: running them again on a migrated database changes nothing", async () => {
    const db = await migrated();
    await expect(migrate(db, migrationFiles)).resolves.toBeUndefined();
  });

  it("ADR-0041 §4: an older version does not open a database a newer one migrated, even if it only added", async () => {
    const db = await migrated();
    const newer = {
      ...migrationFiles,
      "999912310000_probe_added": {
        up: async (probe: Kysely<unknown>) => {
          await probe.schema.createTable("probe_added").addColumn("id", "text").execute();
        },
      },
    };
    await migrate(db, newer);
    await expect(migrate(db, migrationFiles)).rejects.toThrow(
      "previously executed migration 999912310000_probe_added is missing",
    );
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
    await addUser(db);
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
    await addUser(db);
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

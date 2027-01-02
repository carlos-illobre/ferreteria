// RF-CF-33, ADR-0048 §20, ADR-0060 §3: what belongs to this server goes on when a copy is put in place: its Google Drives, the Gmail's id
// and the keys of what the devices keep; who was removed since stays out; and the numbers of what is lost.
import { afterEach, describe, expect, it, vi } from "vitest";
import { nameAsLogo } from "@backend/app/fileOwnerFixtures";
import type { TestApp } from "@backend/app/testApp";
import { openDatabase } from "@backend/db/dialect";
import { carryOver } from "./carryOver";
import { endRecovering, prepare, recoverBench, type RecoverBench } from "./recoverFixtures";
import { recovery } from "./recovery";
import { databaseOrder } from "@backend/db/databaseOrder";

vi.mock("./freeSpace", () => ({
  freeSpacePercent: async () => 50,
  diskBytes: async () => ({ freeBytes: 50e9, totalBytes: 100e9 }),
}));

afterEach(endRecovering);

const at = "2026-12-16T17:00:00.000Z";
const key = (id: string, user_id: string, closed_at: string | null = null) => ({
  ...{ id, user_id, sign_in: `ingreso-${id}`, secret: "s", created_at: at, last_done_at: null, closed_at },
});

const prepared = async (): Promise<RecoverBench> => {
  const bench = await recoverBench();
  await prepare(bench);
  return bench;
};

describe("carryOver", () => {
  it("RF-CF-33: the Drives connected now, with their folders, and the Gmail's id", async () => {
    const bench = await prepared();
    await bench.db.updateTable("backup_drive").set({ folder_id: "carpeta-nueva" }).execute();
    await bench.db
      .insertInto("authorized_user")
      .values({
        id: "nueva",
        email: "nueva@ejemplo.com",
        created_at: at,
        last_seen_at: null,
        removed_at: null,
      })
      .execute();
    const [more] = await bench.db.selectFrom("backup_drive_more").selectAll().execute();
    await bench.db
      .insertInto("backup_drive_more")
      .values({ ...(more as NonNullable<typeof more>), slot: 3, user_id: "nueva" })
      .execute();
    await bench.db
      .insertInto("public_setting")
      .values({ id: "gmailClientId", value: "cliente-inventado", updated_at: at })
      .execute();
    const file = databaseOrder.readyOf(bench.dbFile);
    await carryOver(bench.db, { file, now: new Date(at) });
    const ready = openDatabase(file);
    expect((await ready.selectFrom("backup_drive").select("folder_id").execute())[0]?.folder_id).toBe(
      "carpeta-nueva",
    );
    expect(await ready.selectFrom("backup_drive_more").select("slot").execute()).toEqual([{ slot: 2 }]);
    expect(await ready.selectFrom("public_setting").select("value").execute()).toEqual([
      { value: "cliente-inventado" },
    ]);
    await ready.destroy();
  });

  it("RF-CF-33: with no Drive left, none comes back from the copy", async () => {
    const bench = await prepared();
    await bench.db.deleteFrom("backup_drive").execute();
    await bench.db.deleteFrom("backup_drive_more").execute();
    const file = databaseOrder.readyOf(bench.dbFile);
    await carryOver(bench.db, { file, now: new Date(at) });
    const ready = openDatabase(file);
    expect(await ready.selectFrom("backup_drive").selectAll().execute()).toEqual([]);
    expect(await ready.selectFrom("backup_drive_more").selectAll().execute()).toEqual([]);
    await ready.destroy();
  });

  it("ADR-0060 §3: a key given after the copy still opens what a device kept; one of somebody removed since is closed", async () => {
    const bench = await prepared();
    const [second] = await bench.db.selectFrom("backup_drive_more").select("user_id").execute();
    const gone = String(second?.user_id);
    await bench.db
      .insertInto("offline_key")
      .values([key("despues", bench.userId), key("cerrada", bench.userId, at), key("ajena", gone)])
      .execute();
    await bench.db.updateTable("authorized_user").set({ removed_at: at }).where("id", "=", gone).execute();
    const file = databaseOrder.readyOf(bench.dbFile);
    await carryOver(bench.db, { file, now: new Date(at) });
    // Again, as a second try does: the same.
    await carryOver(bench.db, { file, now: new Date(at) });
    const ready = openDatabase(file);
    const keys = await ready.selectFrom("offline_key").select(["id", "closed_at"]).orderBy("id").execute();
    expect(keys).toEqual([
      { id: "ajena", closed_at: at },
      { id: "cerrada", closed_at: at },
      { id: "despues", closed_at: null },
    ]);
    await ready.destroy();
  });
});

it("RF-CF-33: what is lost is counted by what it is, one or many; what did not change is not named", async () => {
  const bench = await recoverBench();
  const app = { db: bench.db, userId: bench.userId } as unknown as TestApp;
  await nameAsLogo(app, "a".repeat(64));
  await prepare(bench);
  expect(recovery.state().plan).toMatchObject({ lost: ["1 cliente nuevo"] });
  await nameAsLogo(app, "b".repeat(64));
  await prepare(bench);
  expect(recovery.state().plan?.lost).toEqual(["2 clientes nuevos"]);
});

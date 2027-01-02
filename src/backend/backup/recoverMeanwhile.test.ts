// RF-CF-33, ADR-0048 §20: what happens between preparing a copy and putting it in place: nothing is lost that the screen did not say, and
// nothing holds the shop longer than it says.
import { afterEach, describe, expect, it, vi } from "vitest";
import { Hono } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { maintenance } from "@backend/app/maintenance";
import { readSecret, secretsDirOf } from "@backend/app/secretFiles";
import { postJson } from "@backend/app/postJson";
import { testApp } from "@backend/app/testApp";
import { securityLimits } from "@shared/security/securityLimits";
import { confirm, endRecovering, prepare, recoverBench, salesOf, sell, startAgain } from "./recoverFixtures";
import { freeDrivesLeft } from "./drivesLeft";
import { connectedSlots } from "./drives";
import { recovery } from "./recovery";
import { secondUser } from "./severalDrivesFixtures";

vi.mock("./freeSpace", () => ({
  freeSpacePercent: async () => 50,
  diskBytes: async () => ({ freeBytes: 50e9, totalBytes: 100e9 }),
}));

afterEach(endRecovering);

describe("between preparing and recovering", () => {
  it("RF-CF-33: what was sold meanwhile stops it, with the numbers of now; confirmed again, it goes on", async () => {
    const bench = await recoverBench();
    await prepare(bench);
    expect(recovery.state().plan?.lost).toEqual([]);
    await sell(bench.db, "venta-del-medio", 500);
    await confirm(bench);
    expect(recovery.state()).toMatchObject({
      stage: "ready",
      plan: { hasChanged: true, lost: [expect.stringContaining("1 venta por")] },
    });
    expect([bench.ended, maintenance.isOn()]).toEqual([[], false]);
    await confirm(bench);
    expect(bench.ended).toEqual([75]);
  });

  it("RF-CF-33: what was being saved ends first; if it takes too long, it is not recovered", async () => {
    vi.spyOn(securityLimits, "recoverRestSeconds", "get").mockReturnValue(0.2 as never);
    const bench = await recoverBench();
    await prepare(bench);
    let end = (): void => undefined;
    const app = new Hono<AppEnv>().use(maintenance.refuseWrites).post("/slow", async (c) => {
      await new Promise<void>((done) => (end = done));
      return c.json({});
    });
    const saving = app.request("/slow", { method: "POST" });
    await confirm(bench);
    expect([recovery.state().plan?.hasChanged, bench.ended]).toEqual([true, []]);
    setTimeout(() => {
      end();
    }, 60);
    await confirm(bench);
    expect([(await saving).status, bench.ended]).toEqual([200, [75]]);
  });

  it("RF-CF-33: a Google Drive that does not answer does not hold it longer than its limit", async () => {
    vi.spyOn(securityLimits, "recoverCopySeconds", "get").mockReturnValue(0.1 as never);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const bench = await recoverBench();
    await prepare(bench);
    vi.stubGlobal("fetch", () => new Promise(() => undefined));
    await confirm(bench);
    expect(bench.ended).toEqual([75]);
    const db = await startAgain(bench);
    expect(await salesOf(db)).toEqual(["venta-vieja"]);
    await db.destroy();
  });

  it("ADR-0060 §3: while it is put in place no key is given, which the copy would not know", async () => {
    const app = await testApp();
    maintenance.begin();
    expect((await app.request("/api/offline/key")).status).toBe(503);
    expect((await app.request("/api/sell/charge", postJson({}))).status).toBe(503);
    maintenance.end();
    expect((await app.request("/api/offline/key")).status).toBe(200);
  });
});

it("RF-CF-31: the Google Drive of somebody the copy does not know is said before, and frees its place after", async () => {
  const bench = await recoverBench();
  await prepare(bench);
  expect(recovery.state().plan?.notes.join()).not.toContain("Google Drive 2");
  // As if the copy were of before that person: one more that only the database in use knows.
  const { user_id, ...row } = await bench.db
    .selectFrom("backup_drive_more")
    .selectAll()
    .executeTakeFirstOrThrow();
  expect(user_id).toBe(secondUser);
  const created_at = "2026-12-16T17:00:00.000Z";
  await bench.db
    .insertInto("authorized_user")
    .values({ id: "nueva", email: "nueva@ejemplo.com", created_at })
    .execute();
  await bench.db.deleteFrom("backup_drive_more").execute();
  await bench.db
    .insertInto("backup_drive_more")
    .values({ ...row, user_id: "nueva" })
    .execute();
  await prepare(bench);
  expect(recovery.state().plan?.notes).toContain(
    "Google Drive 2 queda desconectado: es de alguien que todavía no estaba.",
  );
  await confirm(bench);
  const db = await startAgain(bench);
  const { filesDir } = bench.context;
  expect(await connectedSlots(filesDir)).toEqual([1, 2]);
  await freeDrivesLeft(db, filesDir);
  expect(await connectedSlots(filesDir)).toEqual([1]);
  expect(await readSecret(secretsDirOf(filesDir), "drive-token", {})).toBeDefined();
  await db.destroy();
});

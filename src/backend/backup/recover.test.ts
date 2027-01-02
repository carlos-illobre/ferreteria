// RF-CF-33, CU-20, ADR-0048 §20: recovering a copy from the screen: prepared apart with what would be lost, put in place at the next
// start with the one of before kept beside it, and back again with «Volver atrás».
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { events } from "@backend/app/events";
import { maintenance } from "@backend/app/maintenance";
import { noticesOf } from "@backend/app/noticesOf";
import { serverRestart } from "@backend/app/serverRestart";
import {
  confirm,
  endRecovering,
  prepare,
  recoverBench,
  salesOf,
  sell,
  startAgain,
  type RecoverBench,
} from "./recoverFixtures";
import { beforesOf } from "./befores";
import { recoverCopies } from "./recoverCopies";
import { recoverRun } from "./recoverRun";
import { recovery } from "./recovery";
import { addPerson } from "./restoreAccessFixtures";

afterEach(endRecovering);

// A disk with room, whatever the one running the tests has.
vi.mock("./freeSpace", () => ({
  freeSpacePercent: async () => 50,
  diskBytes: async () => ({ freeBytes: 50e9, totalBytes: 100e9 }),
}));

describe("recovering a copy", () => {
  it("RF-CF-33: it offers the copies of every Drive, newest first, with their day, kind, size and place", async () => {
    const bench = await recoverBench();
    expect(await recoverCopies(recoverRun(bench.c))).toEqual([
      {
        id: bench.copyId,
        when: "Hoy, 12:00",
        kind: "manual",
        isIncremental: false,
        sizeBytes: expect.any(Number),
        drives: [1, 2],
      },
    ]);
  });

  it("RF-CF-33: prepared, it says what would be lost, and nothing in use changed", async () => {
    const bench = await recoverBench();
    await sell(bench.db, "venta-nueva", 1500);
    await sell(bench.db, "venta-otra", 500);
    await addPerson(bench, "z", "2026-12-16T17:00:00.000Z");
    await prepare(bench);
    expect(recovery.state()).toMatchObject({
      stage: "ready",
      plan: { id: bench.copyId, when: "Hoy, 12:00", kind: "manual", missingFiles: 0 },
    });
    expect(recovery.state().plan?.lost).toEqual([expect.stringMatching(/^2 ventas por \$\s?2\.000$/)]);
    expect(await salesOf(bench.db)).toEqual(["venta-nueva", "venta-otra", "venta-vieja"]);
    expect(maintenance.isOn()).toBe(false);
  });

  it("RF-CF-33: confirmed, a copy of today goes to the Drives, the process ends and the next start has the copy", async () => {
    const bench = await recoverBench();
    await sell(bench.db, "venta-nueva", 1500);
    await prepare(bench);
    const told = vi.spyOn(events, "sendAll");
    await confirm(bench);
    expect(told).toHaveBeenCalledWith("recovering", { isOn: true });
    expect([bench.ended, maintenance.isOn()]).toEqual([[75], true]);
    expect(bench.copies().filter(({ name }) => name.endsWith(".gz"))).toHaveLength(2);
    const db = await startAgain(bench);
    expect(await salesOf(db)).toEqual(["venta-vieja"]);
    expect(await db.selectFrom("session").selectAll().execute()).toEqual([]);
    expect(existsSync(join(bench.dataDir, ".recover"))).toBe(false);
    expect(readdirSync(bench.dataDir)).toContain("ferrebress.db.before-20261216T180000Z");
    const logged = await db.selectFrom("audit_entry").select(["type", "user_id", "device"]).execute();
    expect(logged).toContainEqual({ type: "backup.recovered", user_id: bench.userId, device: "computer" });
    const asked = {
      permissions: new Set(["backups.view"]),
      now: bench.context.clock(),
      places: ["backups" as const],
    };
    expect((await noticesOf(db, asked)).map(({ text }) => text)).toContainEqual(
      expect.stringContaining("Se restauró la copia"),
    );
    expect((await db.selectFrom("backup_drive_more").select("slot").execute()).length).toBe(1);
    await db.destroy();
  });

  it("RF-CF-33: «Volver atrás» brings back what was there before, with the same care", async () => {
    const bench = await recoverBench();
    await sell(bench.db, "venta-nueva", 1500);
    await prepare(bench);
    await confirm(bench);
    const db = await startAgain(bench);
    const again = { ...bench, db, c: { var: { ...bench.c.var, db } } as unknown as RecoverBench["c"] };
    serverRestart.use({ close: () => db.destroy(), exit: (code) => void bench.ended.push(code) });
    recovery.failed("");
    await sell(db, "venta-del-medio", 10);
    bench.setNow("2026-12-16T19:00:00.000Z");
    const before = "ferrebress.db.before-20261216T180000Z";
    const offered = await beforesOf(bench.dbFile, bench.context.clock());
    expect(offered.find(({ id }) => id === before)).toMatchObject({
      when: "Hoy, 15:00",
      kind: null,
      drives: [],
    });
    await prepare(again, before);
    expect(recovery.state().plan?.lost).toEqual([expect.stringContaining("1 venta por")]);
    maintenance.end();
    await confirm(again, before);
    const back = await startAgain(bench);
    expect(await salesOf(back)).toEqual(["venta-nueva", "venta-vieja"]);
    await back.destroy();
  });

  it("RF-CF-33: a start that fails with the copy ends; the next one goes back alone, and says so", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const bench = await recoverBench();
    await sell(bench.db, "venta-nueva", 1500);
    await prepare(bench);
    await confirm(bench);
    await expect(startAgain(bench, "no arranca")).rejects.toThrow("no arranca");
    const db = await startAgain(bench);
    expect(await salesOf(db)).toEqual(["venta-nueva", "venta-vieja"]);
    expect(
      await db
        .selectFrom("backup_run")
        .select(["status", "reason"])
        .where("operation", "=", "restore")
        .execute(),
    ).toEqual([{ status: "failed", reason: "recoverWentBack" }]);
    expect(await db.selectFrom("anomaly").select("type").execute()).toContainEqual({ type: "serverError" });
    await db.destroy();
  });
});

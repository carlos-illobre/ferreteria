// RF-CF-33, RF-CF-24, ADR-0048 §20: what stops recovering a copy from the screen, before and after confirming it, leaves everything as it
// was and is told in plain words.
import { existsSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { events } from "@backend/app/events";
import { maintenance } from "@backend/app/maintenance";
import { serverRestart } from "@backend/app/serverRestart";
import { breakReferences } from "@backend/db/brokenReferencesFixtures";
import { vacuumInto } from "@backend/db/dialect";
import type { FakeDrive } from "./drive/driveFixtures";
import { leaveRecover, prepareRecover } from "./prepareRecover";
import { confirm, endRecovering, prepare, recoverBench, salesOf } from "./recoverFixtures";
import { recoverCopies } from "./recoverCopies";
import { recoverRun } from "./recoverRun";
import { recovery } from "./recovery";
import { startBackupRun } from "./startBackupRun";

afterEach(endRecovering);

// A disk with room, whatever the one running the tests has.
const server = vi.hoisted(() => ({ free: 50 }));
vi.mock("./freeSpace", () => ({
  freeSpacePercent: async () => server.free,
  diskBytes: async () => ({ freeBytes: 50e9, totalBytes: 100e9 }),
}));

const spoilCopies = (drive: FakeDrive): void => {
  for (const file of drive.files.values()) if (file.name.endsWith(".gz")) file.bytes = Buffer.from("rota");
};

describe("what stops a recovery leaves everything as it was", () => {
  const quiet = (): void => void vi.spyOn(console, "error").mockImplementation(() => undefined);

  it("RF-CF-33: only a copy that was prepared, this one, and not long ago", async () => {
    const bench = await recoverBench();
    await expect(confirm(bench)).rejects.toMatchObject({ code: "recover_not_ready" });
    await prepare(bench);
    await expect(confirm(bench, "otra.db.gz")).rejects.toMatchObject({ code: "recover_not_ready" });
    bench.setNow("2026-12-16T18:31:00.000Z");
    await expect(confirm(bench)).rejects.toMatchObject({ code: "recover_not_ready" });
    expect([bench.ended, maintenance.isOn()]).toEqual([[], false]);
  });

  it("RF-CF-33: one at a time, and not while a copy is being made", async () => {
    const bench = await recoverBench();
    const first = await prepareRecover(bench.c, bench.copyId);
    await expect(prepareRecover(bench.c, bench.copyId)).rejects.toMatchObject({ code: "recover_busy" });
    await leaveRecover(bench.c);
    await first.done;
    expect(recovery.state().stage).toBe("ready");
    await bench.db.updateTable("backup_run").set({ busy: 1 }).execute();
    await expect(confirm(bench)).rejects.toMatchObject({ code: "recover_copy_running" });
    await leaveRecover(bench.c);
    expect([recovery.state().stage, existsSync(join(bench.dataDir, ".recover"))]).toEqual(["idle", false]);
  });

  it("RF-CF-33: a copy damaged, of another system or gone from Drive, or a Drive that does not answer, is told", async () => {
    quiet();
    const bench = await recoverBench();
    const problemOf = async (id: string): Promise<string | null> => {
      await prepare(bench, id);
      return recovery.state().problem;
    };
    expect(await problemOf("otro-pruebas-2026-12-16T1500Z-manual.db.gz")).toContain("no es de este sistema");
    expect(await problemOf("../ferrebress.db")).toContain("no es de este sistema");
    expect(await problemOf("ferrebress.db.before-20200101T000000Z")).toContain("no es de este sistema");
    [bench.drive, bench.second].forEach(spoilCopies);
    expect(await problemOf(bench.copyId)).toContain("suma de control");
    bench.drive.revoked = bench.second.revoked = true;
    expect(await problemOf(bench.copyId)).toBe("Google cortó el acceso a Drive.");
    expect(await recoverCopies(recoverRun(bench.c))).toEqual([]);
    expect(await salesOf(bench.db)).toEqual(["venta-vieja"]);
  });

  it("RF-CF-33: a database of before that is not sound is refused", async () => {
    quiet();
    const bench = await recoverBench();
    const before = "ferrebress.db.before-20261201T000000Z";
    writeFileSync(join(bench.dataDir, before), "no es una base");
    await prepare(bench, before);
    expect(recovery.state()).toMatchObject({ stage: "failed", plan: null });
  });

  it("RF-CF-33: what fails once confirmed, before the process ends, goes on as before", async () => {
    quiet();
    const bench = await recoverBench();
    await prepare(bench);
    serverRestart.use(null);
    const told = vi.spyOn(events, "sendAll");
    await confirm(bench);
    expect(recovery.state()).toMatchObject({
      stage: "failed",
      problem: expect.stringContaining("quedó como estaba"),
    });
    expect([maintenance.isOn(), existsSync(join(bench.dataDir, ".recover"))]).toEqual([false, false]);
    expect(told).toHaveBeenCalledWith("recovering", { isOn: false });
    expect(await salesOf(bench.db)).toEqual(["venta-vieja"]);
  });

  it("RF-CF-24, ADR-0057 §5: preproduction recovers only by the terminal", async () => {
    const bench = await recoverBench();
    vi.stubEnv("BACKUP_ENVIRONMENT", "preproduccion");
    await expect(prepare(bench)).rejects.toMatchObject({ code: "recover_not_here" });
  });

  it("RF-CF-33: a copy that starts just then stops it", async () => {
    quiet();
    const bench = await recoverBench();
    await prepare(bench);
    vi.spyOn(events, "sendAll").mockImplementation(async (name) => {
      if (name === "recovering")
        await startBackupRun(bench.db, { run: { operation: "test", copyKind: null }, now: new Date() });
    });
    await confirm(bench);
    expect([recovery.state().stage, bench.ended]).toEqual(["failed", []]);
  });

  it("RF-CF-33: a database of before with broken references is refused", async () => {
    const bench = await recoverBench();
    const name = "ferrebress.db.before-20261201T000000Z";
    await vacuumInto(bench.db, join(bench.dataDir, name));
    server.free = 2;
    await prepare(bench, name);
    expect(recovery.state().problem).toContain("No hay lugar en el servidor");
    server.free = 50;
    await breakReferences(join(bench.dataDir, name));
    await prepare(bench, name);
    expect(recovery.state().problem).toBe("La base de antes no pasó la revisión. No se tocó nada.");
  });

  it("RF-CF-33: the prepared one gone when it is confirmed leaves everything as it was", async () => {
    quiet();
    const bench = await recoverBench();
    await prepare(bench);
    rmSync(join(bench.dataDir, ".recover", "ready.db"));
    await confirm(bench);
    expect([recovery.state().stage, maintenance.isOn(), bench.ended]).toEqual(["failed", false, []]);
  });
});

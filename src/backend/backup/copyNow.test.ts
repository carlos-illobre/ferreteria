// CU-20 «hacer una copia ahora», RF-CF-09, RF-CF-12, RF-US-29 (plan C16): the copy answers at once with the state
// showing it running and ends after the answer, in the invented Drive; every screen of the copies hears when it ends.
// With another one running: «Ya se está haciendo una copia».
import { afterEach, describe, expect, it, vi } from "vitest";
import { events } from "@backend/app/events";
import { holdOnly } from "@backend/app/permissionFixtures";
import { storedFailures } from "@backend/app/failuresFixtures";
import { testApp } from "@backend/app/testApp";
import { backupTimer } from "./backupTimer";
import { addRun, screenData } from "./backupScreenFixtures";
import { connectTestApp } from "./connectTestApp";
import { afterCopy } from "./copyNow";
import { connectThroughGoogle } from "./driveConnectFixtures";
import { freeSpacePercent } from "./freeSpace";

// The route asks the real disk: here, one with room, whatever the free space of the one running the tests.
vi.mock("./freeSpace", { spy: true });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const copyNow = { method: "POST" };

// The event that says a copy ended, once it goes.
const toldEnded = (): Promise<unknown[]> =>
  new Promise((resolve) => {
    vi.spyOn(events, "sendAll").mockImplementation(async (...args) => resolve(args));
  });

describe("a copy now", () => {
  it("CU-20: it answers at once with the copy running, which ends in Drive and tells every screen", async () => {
    const { test, google } = await connectTestApp();
    await connectThroughGoogle(test, google);
    // Google answers only once the test has seen the copy running.
    let reachGoogle = (): void => undefined;
    const reached = new Promise<void>((resolve) => (reachGoogle = resolve));
    vi.stubGlobal("fetch", async (...args: Parameters<typeof fetch>) => {
      await reached;
      return google.fetch(...args);
    });
    vi.mocked(freeSpacePercent).mockResolvedValue(50);
    const told = toldEnded();
    const response = await test.request("/api/backup/copyNow", copyNow);
    expect(await response.json()).toEqual({ isAlreadyRunning: false });
    expect((await screenData(test)).lastCopy).toMatchObject({ copyKind: "manual", status: "running" });
    reachGoogle();
    expect(await told).toEqual(["backupChanged", {}]);
    const data = await screenData(test);
    expect(data.lastCopy).toMatchObject({ copyKind: "manual", status: "done", when: "Hoy, 12:00" });
    expect(data.kept).toEqual([{ kind: "manual", count: 1, bytes: expect.any(Number) }]);
    // ADR-0048 §3.4: the first good copy, so the folder no longer asks to be moved.
    expect(data.drives.map(({ foldersToMove }) => foldersToMove)).toEqual([[]]);
  });

  it("CU-20: with another copy running, «Ya se está haciendo una copia» and nothing else starts", async () => {
    const { test, google } = await connectTestApp();
    await connectThroughGoogle(test, google);
    await addRun(test.db, {
      started_at: "2026-12-16T14:59:00.000Z",
      status: "running",
      busy: 1,
      finished_at: null,
    });
    const response = await test.request("/api/backup/copyNow", copyNow);
    expect(await response.json()).toEqual({ isAlreadyRunning: true });
    expect(await test.db.selectFrom("backup_run").select("id").execute()).toHaveLength(1);
  });

  it("RF-CF-13: without Drive the copy fails with its reason in plain words, and the screens hear it too", async () => {
    const { test } = await connectTestApp();
    const told = toldEnded();
    await test.request("/api/backup/copyNow", copyNow);
    await told;
    expect((await screenData(test)).lastCopy).toMatchObject({
      status: "failed",
      text: "Google Drive no está conectado.",
    });
  });

  it("S5 SRV-6: what breaks even the record of a failed copy goes to Anomalías and arms the timer again, and the screens still hear it", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const told = toldEnded();
    const rearm = vi.spyOn(backupTimer, "rearm").mockResolvedValue();
    const { db } = await testApp();
    const clock = () => new Date("2026-12-16T15:00:00.000Z");
    await afterCopy({ db, clock }, Promise.reject(new Error("la base se cerró")));
    expect(await told).toEqual(["backupChanged", {}]);
    expect(logged).toHaveBeenCalledWith("A copy made by hand stopped:", expect.any(Error));
    expect(rearm).toHaveBeenCalledOnce();
    expect(await storedFailures({ db })).toMatchObject([{ data: { where: "copias de seguridad" } }]);
  });

  it("RF-US-19, RF-US-29: it asks for backups.copy, and for a confirmation", async () => {
    const { test } = await connectTestApp();
    await test.db.updateTable("session").set({ confirmed_until: null }).execute();
    const unconfirmed = await test.request("/api/backup/copyNow", copyNow);
    expect(await unconfirmed.json()).toMatchObject({ code: "confirm_needed", permission: "backups.copy" });
    await holdOnly(test, ["params.edit"]);
    expect((await test.request("/api/backup/copyNow", copyNow)).status).toBe(403);
    expect(await test.db.selectFrom("backup_run").select("id").execute()).toEqual([]);
  });

  it("CU-20: without the copies configured there is no copy", async () => {
    const { test } = await connectTestApp({}, {});
    expect((await test.request("/api/backup/copyNow", copyNow)).status).toBe(503);
  });
});

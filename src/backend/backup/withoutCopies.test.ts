// RF-CF-23, RF-CF-26, ADR-0057 §5: preproduction makes no copies. Connecting Drive, a copy now and the settings are
// refused; the timer is not armed, so no copy, test nor anomaly of the copies ever runs; «Copias de seguridad» says the
// environment makes no copies, with only the notices of the place («Se restauró la copia…»).
import { afterEach, describe, expect, it, vi } from "vitest";
import { openNotice } from "@backend/app/openNotice";
import { postJson } from "@backend/app/postJson";
import { backupTimer } from "./backupTimer";
import { minutes, timerBench, timerEnv } from "./backupTimerFixtures";
import { screenData } from "./backupScreenFixtures";
import { connectTestApp, savedToken } from "./connectTestApp";
import { backupEnv } from "./driveConnectFixtures";

const preproduction = { ...backupEnv, BACKUP_ENVIRONMENT: "preproduccion" };

afterEach(() => {
  backupTimer.stop();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const refused = { code: "environment_without_copies", message: "This environment makes no copies." };

describe("an environment without copies", () => {
  it.each([
    ["/api/backup/drive/connect", { method: "POST" }],
    ["/api/backup/copyNow", { method: "POST" }],
    ["/api/backup/settings", postJson({ values: { backupEveryHours: 4 } })],
  ])("RF-CF-23: %s is refused, and Google is never reached", async (path, init) => {
    const { test, google, secretsDir } = await connectTestApp({}, preproduction);
    const response = await test.request(path, init);
    expect([response.status, await response.json()]).toEqual([409, refused]);
    expect(google.drive.calls).toEqual([]);
    expect(await savedToken(secretsDir)).toBeUndefined();
  });

  it("RF-CF-23: the state says it makes no copies: nothing of Drive, nothing scheduled, no record nor settings", async () => {
    const { test } = await connectTestApp({}, preproduction);
    await openNotice(test.db, {
      kind: "backupRestored",
      params: { name: "ferrebress-produccion-copia.db.gz", changes: 0 },
      now: new Date("2026-12-16T14:00:00Z"),
    });
    const data = await screenData(test);
    expect({ ...data, notices: data.notices.map(({ text }) => text) }).toEqual({
      connection: "noCopies",
      folderToMove: null,
      lastCopy: null,
      lastTest: null,
      kept: [],
      nextCopy: null,
      nextTest: null,
      nextAnnualDeleted: null,
      toSafekeep: null,
      uncopiedHours: null,
      runs: [],
      settings: [],
      notices: ["Se restauró la copia ferrebress-produccion-copia.db.gz desde la terminal del servidor."],
    });
  });

  it("RF-CF-23, RNF-28: the copies' timer is not armed: no copy, no test, nothing waits", async () => {
    const bench = await timerBench("2026-12-14T10:00:00", {
      ...timerEnv,
      BACKUP_ENVIRONMENT: "preproduccion",
    });
    await backupTimer.start(bench.context, bench.tasks);
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(minutes(48 * 60));
    expect(bench.asked).toEqual([]);
    expect(await bench.db.selectFrom("backup_run").select("id").execute()).toEqual([]);
  });
});

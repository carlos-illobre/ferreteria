// RF-CF-23, RF-CF-26, ADR-0057 §5: preproduction makes no copies. Connecting Drive, a copy now and the settings are
// refused; the timer is not armed, so no copy, test nor anomaly of the copies ever runs; «Copias de seguridad» says the
// environment makes no copies, with only the notices of the place («Se restauró la copia…»).
import { afterEach, describe, expect, it, vi } from "vitest";
import { openNotice } from "@backend/app/openNotice";
import { postJson } from "@backend/app/postJson";
import { backupTimer } from "./backupTimer";
import { minutes, timerBench, timerEnv } from "./backupTimerFixtures";
import { screenData } from "./backupScreenFixtures";
import { backupNotices, connectTestApp, savedToken } from "./connectTestApp";
import { backupEnv, connectThroughGoogle } from "./driveConnectFixtures";
import { fakeRefreshToken } from "./drive/driveFixtures";
import { onStart } from "./onStart";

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
      drives: [],
      hasDrivePlace: false,
      space: null,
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

// S7 SRV-3: the environment said another valid name for a while (production's env copied whole), and Drive was
// connected. It may be the same grant as production's: giving it back to Google would cut production's copies.
describe("a Drive token left where no copies are made", () => {
  const connectedByMistake = async () => {
    const connected = await connectTestApp({}, { ...backupEnv, BACKUP_ENVIRONMENT: "produccion" });
    await connectThroughGoogle(connected.test, connected.google);
    expect(await savedToken(connected.secretsDir)).toBe(fakeRefreshToken);
    return connected;
  };

  it.each(["preproduccion", "", "produccion "])(
    "RF-CF-23 (S7 SRV-3): with the environment %j it can be deleted, without a word to Google nor a notice",
    async (environment) => {
      const { test, google, secretsDir } = await connectedByMistake();
      const told = await backupNotices(test.db);
      vi.stubEnv("BACKUP_ENVIRONMENT", environment);
      const response = await test.request("/api/backup/drive/disconnect", postJson({}));
      expect([response.status, await response.json()]).toEqual([200, { connection: "disconnected" }]);
      expect(await savedToken(secretsDir)).toBeUndefined();
      expect(google.revoked).toEqual([]);
      expect(await backupNotices(test.db)).toEqual(told);
    },
  );

  it.each([
    ["preproduccion", undefined, 1],
    ["", fakeRefreshToken, 0],
  ])(
    "RF-CF-23 (S7 SRV-3): starting with the environment %j, the token kept is %j",
    async (environment, kept, logged) => {
      const { test, google, secretsDir } = await connectedByMistake();
      const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
      vi.stubEnv("BACKUP_ENVIRONMENT", environment);
      const start = { db: test.db, clock: () => new Date("2026-12-16T15:00:00Z"), filesDir: test.filesDir };
      await onStart(start);
      await onStart(start);
      expect(await savedToken(secretsDir)).toBe(kept);
      expect(google.revoked).toEqual([]);
      expect(log).toHaveBeenCalledTimes(logged);
      log.mockRestore();
    },
  );
});

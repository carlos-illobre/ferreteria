// CU-20 «ver el estado», RF-CF-12, RF-CF-13, RF-CF-20, ADR-0048 §3 (plan C16): what «Copias de seguridad» shows: how
// the copies are connected (never the account), the last and next copy and test, what is kept in Drive, the last
// operations with their reasons in plain words, the settings of this environment and the notices of the place.
import { afterEach, describe, expect, it, vi } from "vitest";
import { openNotice } from "@backend/app/openNotice";
import { addRun, screenData } from "./backupScreenFixtures";
import { connectTestApp } from "./connectTestApp";
import { connectThroughGoogle, ownerEmail } from "./driveConnectFixtures";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

// Wednesday 16/12/2026 at 12:00 in Argentina (testApp's clock): yesterday and the day before, in UTC.
const yesterday = (time: string): string => `2026-12-15T${time}:00.000Z`;

const connected = async (): Promise<Awaited<ReturnType<typeof connectTestApp>>> => {
  const connect = await connectTestApp();
  await connectThroughGoogle(connect.test, connect.google);
  return connect;
};

describe("the state of the copies", () => {
  it("CU-20: without the copies configured on the server, only that and the notices", async () => {
    const { test } = await connectTestApp({}, {});
    await openNotice(test.db, {
      kind: "backupRestored",
      params: { name: "ferrebress-pruebas-copia.db.gz" },
      now: new Date("2026-12-16T14:00:00Z"),
    });
    const data = await screenData(test);
    expect(data).toMatchObject({ connection: "unconfigured", lastCopy: null, runs: [], settings: [] });
    expect(data.notices.map(({ text }) => text)).toEqual([
      "Se restauró la copia ferrebress-pruebas-copia.db.gz desde la terminal del servidor.",
    ]);
  });

  it("CU-20 ADR-0048 §8: without Drive, the record and the settings of this environment, nothing of Drive nor scheduled", async () => {
    const { test } = await connectTestApp();
    await addRun(test.db, { started_at: yesterday("20:15"), copy_kind: "diaria" });
    const data = await screenData(test);
    expect(data).toMatchObject({
      connection: "disconnected",
      drives: [],
      hasDrivePlace: true,
      kept: [],
      nextCopy: null,
      nextTest: null,
      toSafekeep: null,
      lastCopy: { copyKind: "diaria", status: "done", when: "Ayer, 17:15", sizeBytes: 1_000_000 },
    });
    expect(data.settings).toHaveLength(20);
    expect(data.settings).toContainEqual({
      id: "backupEveryHours",
      unit: "hours",
      value: 8,
      initial: 8,
      min: 1,
      max: 8,
    });
  });

  it("CU-20 ADR-0048 §3.4: just connected, «Mové la carpeta…» with its link, and the next copy and test", async () => {
    const { test } = await connected();
    const [folder] = await test.db.selectFrom("backup_drive").select("folder_id").execute();
    const data = await screenData(test);
    expect(data).toMatchObject({
      connection: "connected",
      drives: [
        {
          ...{ slot: 1, isConnected: true, since: "Hoy, 12:00", lastGood: null, copies: 0, bytes: 0 },
          ...{ freeBytes: null, problem: null },
          ...{ filesPending: 0, filesProblem: null },
          foldersToMove: [
            { name: "pruebas", url: `https://drive.google.com/drive/folders/${folder?.folder_id}` },
          ],
        },
      ],
      lastCopy: null,
      nextCopy: "Hoy, 17:15",
      nextTest: "Hoy, 18:00",
    });
    expect(data.notices.map(({ text }) => text)).toEqual([
      "Usuario de prueba conectó Google Drive para las copias.",
    ]);
    expect(JSON.stringify(data)).not.toContain(ownerEmail);
  });

  it("RF-CF-09: without a closing copy nor a slot in the hours, there is no next copy", async () => {
    const { test } = await connected();
    await test.db
      .insertInto("param")
      .values({ id: "backupClosingCopy", value_e4: 0, updated_at: "2026-12-16T14:00:00.000Z" })
      .execute();
    expect(await screenData(test)).toMatchObject({ nextCopy: null, nextTest: "Hoy, 18:00" });
  });

  it("RF-CF-10 RF-CF-12 ADR-0048 §7 §11.6: what is kept of each kind and its size; the next annual deleted; the last to safekeep", async () => {
    const { test } = await connected();
    await addRun(test.db, {
      started_at: "2026-01-01T02:00:00.000Z",
      copy_kind: "anual",
      keep_until: "2030-06-01T15:00:00.000Z",
    });
    await addRun(test.db, {
      started_at: "2025-01-01T02:00:00.000Z",
      copy_kind: "anual",
      keep_until: "2031-06-01T15:00:00.000Z",
    });
    await addRun(test.db, {
      started_at: "2026-11-01T02:00:00.000Z",
      copy_kind: "mensual",
      file_name: "mensual-de-prueba.db.gz",
      drive_file_id: "id-mensual",
    });
    await addRun(test.db, { started_at: yesterday("15:00"), size_bytes: 2_000_000 });
    await addRun(test.db, { started_at: yesterday("17:00"), size_bytes: 3_000_000 });
    await addRun(test.db, { started_at: yesterday("18:00"), trashed_at: yesterday("19:00") });
    const data = await screenData(test);
    expect(data.kept).toEqual([
      { kind: "frecuente", count: 2, bytes: 5_000_000 },
      { kind: "mensual", count: 1, bytes: 1_000_000 },
      { kind: "anual", count: 2, bytes: 2_000_000 },
    ]);
    // Made on 31/12/2025 in Argentina, kept as the settings said then.
    expect(data.nextAnnualDeleted).toEqual({ year: 2025, when: "01/06/2030" });
    expect(data.toSafekeep).toEqual({
      name: "mensual-de-prueba.db.gz",
      url: "https://drive.google.com/file/d/id-mensual/view",
    });
    expect(data.drives.map(({ foldersToMove }) => foldersToMove)).toEqual([[]]);
  });

  it("RF-CF-09: a copy whose time passed (the server was down) is due now", async () => {
    const { test } = await connected();
    await addRun(test.db, { started_at: yesterday("12:00") });
    expect((await screenData(test)).nextCopy).toBe("Hoy, 12:00");
  });
});

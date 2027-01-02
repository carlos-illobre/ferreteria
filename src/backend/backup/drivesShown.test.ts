// RF-CF-12, RF-CF-31, ADR-0048 §16: what the screen says of each Google Drive: one Google cut stays in sight, and why the last copy is
// not in one of them.
import { afterEach, expect, it, vi } from "vitest";
import { deleteSecret } from "@backend/app/secretFiles";
import { addRun, screenData } from "./backupScreenFixtures";
import { disconnect, drivesWorld, owner } from "./connectSecondFixtures";
import { placeCopy } from "./copyPlaces";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("RF-CF-31: one Google cut stays in sight, with why, until it is connected again or taken off", async () => {
  const { test, secretsDir, connect } = await drivesWorld();
  await connect(owner);
  await connect("super2@ejemplo.com");
  await test.db.updateTable("backup_drive_more").set({ cut_at: "2026-12-16T15:00:00.000Z" }).execute();
  await deleteSecret(secretsDir, "drive-token-2");
  expect((await screenData(test)).drives[1]).toMatchObject({
    ...{ slot: 2, isConnected: false, problem: "Google cortó el acceso a Drive.", foldersToMove: [] },
  });
  expect(await (await disconnect(test, 2)).json()).toEqual({ connection: "connected" });
  expect((await screenData(test)).drives).toHaveLength(1);
});

it("RF-CF-12: why the last copy is not in one of them, until one gets there; and the run says where it is not", async () => {
  const { test, connect } = await drivesWorld();
  await connect(owner);
  await connect("super2@ejemplo.com");
  const missed = await addRun(test.db, { started_at: "2026-12-16T12:00:00.000Z" });
  const row = { run_id: missed, drive_file_id: null, trashed_at: null, missing_at: null };
  await test.db
    .insertInto("backup_drive_copy")
    .values({ ...row, slot: 2, reason: "driveFull" })
    .execute();
  await test.db
    .insertInto("backup_drive_file")
    .values({
      ...{ slot: 2, name: "a.webp", drive_file_id: "archivo", size_bytes: 30 },
      ...{ needed_from: "x", needed_until: "x" },
    })
    .execute();
  await test.db
    .insertInto("backup_drive_space")
    .values({ slot: 2, free_bytes: 5, seen_at: "x", files_pending: 12, files_reason: "driveFull" })
    .execute();
  await addRun(test.db, { started_at: "2026-12-16T11:00:00.000Z" });
  const data = await screenData(test);
  expect(data.drives.map(({ problem }) => problem)).toEqual([null, "No hay lugar en Google Drive."]);
  expect(data.drives.map(({ freeBytes }) => freeBytes)).toEqual([null, 5]);
  expect(data.drives[1]).toMatchObject({
    filesBytes: 30,
    filesPending: 12,
    filesProblem: "No hay lugar en Google Drive.",
  });
  expect(data.drives[0]?.lastGood).toBe("Hoy, 09:00");
  expect(data.lastCopy?.text).toBe("No llegó a Google Drive 2");
  await test.db.updateTable("backup_drive_copy").set({ reason: "de-otra-version" }).execute();
  expect((await screenData(test)).drives[1]?.problem).toBe("La copia no se pudo terminar.");
  const later = await addRun(test.db, { started_at: "2026-12-16T14:00:00.000Z" });
  await placeCopy(test.db, { runId: later, slot: 2 }, "archivo");
  expect((await screenData(test)).drives[1]?.problem).toBeNull();
});

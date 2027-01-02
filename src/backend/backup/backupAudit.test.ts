// What Copias de seguridad leaves in the audit (RF-AU-02, RF-AU-05, RF-AU-10, RF-CF-20, ADR-0048 §11.9, plan C17):
// each action of a person, with who, and how it ended when it did nothing; never a secret nor an id of Drive. What the
// system does alone and a restore from the terminal leave nothing.
import { afterEach, describe, expect, it, vi } from "vitest";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import { postJson } from "@backend/app/postJson";
import type { TestApp } from "@backend/app/testApp";
import { backupTimer } from "./backupTimer";
import { addRun } from "./backupScreenFixtures";
import { connectTestApp } from "./connectTestApp";
import { copyBench, type CopyBench } from "./copyFixtures";
import { connectThroughGoogle } from "./driveConnectFixtures";
import { fakeAccessToken, fakeRefreshToken } from "./drive/driveFixtures";
import { onStart } from "./onStart";
import { before, readyFile, openReady, restoreWith } from "./restoreFixtures";
import { benchWithCopies } from "./restoreTestFixtures";
import { runRestoreTest } from "./restoreTest";

afterEach(() => {
  backupTimer.stop();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const post = { method: "POST" };
const summary = async (test: TestApp) =>
  (await entriesOf(test.db)).map((entry) => [entry.type, entry.outcome, entry.outcomeCode]);

describe("what a person does with the copies", () => {
  it("RF-AU-05: the settings, before and after, with who and how they confirmed", async () => {
    const { test } = await connectTestApp();
    await test.request("/api/backup/settings", postJson({ values: { backupEveryHours: 4 } }));
    const [entry] = await entriesOf(test.db);
    expect(entry).toMatchObject({
      ...{ type: "backup.settingsSaved", group: "Copias de seguridad", userId: test.userId, outcome: "done" },
      changes: [{ table: "param", key: { id: "backupEveryHours" }, fields: { value_e4: [null, 40_000] } }],
      reasons: [{ permission: "backups.settings" }],
    });
    expect(entry && phraseOf(entry)).toBe("Cambió los ajustes de las copias");
  });

  it("RF-AU-05: connecting Drive is one entry, where it ends, and disconnecting another; no secret in them", async () => {
    const { test, google } = await connectTestApp();
    await connectThroughGoogle(test, google);
    await test.request("/api/backup/drive/disconnect", postJson({}));
    await test.request("/api/backup/drive/disconnect", postJson({}));
    expect(await summary(test)).toEqual([
      ["backup.driveConnected", "done", null],
      ["backup.driveDisconnected", "done", null],
      ["backup.driveDisconnected", "rejected", "not_connected"],
    ]);
    const entries = await entriesOf(test.db);
    expect(entries.map(({ userId }) => userId)).toEqual([test.userId, test.userId, test.userId]);
    expect(entries.map((entry) => phraseOf(entry))).toContain("Conectó Google Drive para las copias");
    expect(entries.map((entry) => phraseOf(entry))).toContain("Desconectó Google Drive de las copias");
    const { folder_id } = await test.db
      .selectFrom("backup_drive")
      .select("folder_id")
      .executeTakeFirstOrThrow();
    const written = JSON.stringify(entries);
    for (const secret of [fakeRefreshToken, fakeAccessToken, String(folder_id), "codigo-de-prueba"])
      expect(written).not.toContain(secret);
  });

  it.each([
    [{ email: "otra@ejemplo.com" }, "other_account"],
    [{ hasDriveFile: false }, "not_connected"],
  ])("RF-AU-10: coming back from Google with %j did not connect: rejected, %s", async (consent, code) => {
    const { test, google } = await connectTestApp(consent);
    await connectThroughGoogle(test, google);
    expect(await summary(test)).toEqual([["backup.driveConnected", "rejected", code]]);
  });

  it("RF-AU-05, RF-AU-10: a copy by hand, and one asked while another runs", async () => {
    const { test } = await connectTestApp();
    await addRun(test.db, {
      ...{ started_at: "2026-12-16T14:59:00.000Z", status: "running", busy: 1, finished_at: null },
    });
    await test.request("/api/backup/copyNow", post);
    await test.db.deleteFrom("backup_run").execute();
    await test.request("/api/backup/copyNow", post);
    expect(await summary(test)).toEqual([
      ["backup.copyAsked", "rejected", "copy_already_running"],
      ["backup.copyAsked", "done", null],
    ]);
    const [entry] = await entriesOf(test.db);
    expect(entry && phraseOf(entry)).toBe("Pidió una copia de seguridad");
  });
});

describe("what is no action of a person in the app", () => {
  const audited = async ({ db }: Pick<CopyBench, "db">): Promise<unknown[]> =>
    db.selectFrom("audit_entry").select("id").execute();

  it("RF-AU-02: a scheduled copy, a restore test and the start leave nothing", async () => {
    const bench = await benchWithCopies();
    await runRestoreTest(bench.context);
    await onStart(bench.context);
    expect(await audited(bench)).toEqual([]);
  });

  it("RF-AU-02, ADR-0050 §12: a restore from the terminal leaves nothing: only its notice", async () => {
    const bench = await benchWithCopies();
    const [name] = bench.copies().map((file) => file.name) as [string];
    const { status } = await restoreWith(bench, ["preparar", name, readyFile(bench), before]);
    expect(status).toBe(0);
    const ready = openReady(bench);
    const { filesDir } = (await copyBench()).context;
    await onStart({ db: ready, clock: bench.context.clock, filesDir });
    expect(await audited({ db: ready })).toEqual([]);
    expect(await ready.selectFrom("permission_notice").select("kind").execute()).toEqual([
      { kind: "backupRestored" },
    ]);
    await ready.destroy();
    expect(await audited(bench)).toEqual([]);
  });
});

it("S4 SRV-13: a link to Google's return that this session never asked for leaves nothing in their name", async () => {
  const { test } = await connectTestApp();
  const response = await test.request("/api/backup/drive/callback?state=x&code=y");
  expect(response.headers.get("Location")).toBe("/backups?drive=notConnected");
  expect(await entriesOf(test.db)).toEqual([]);
});

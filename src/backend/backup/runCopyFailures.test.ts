// RF-CF-11, RF-CF-13, ADR-0048 §2 capa 3, §8, §9 and §11.10 (plan C9): a copy that cannot be made uploads nothing,
// ends with its reason through reportBackupProblem, frees the slot and leaves no temporary file.
import { afterEach, describe, expect, it, vi } from "vitest";
import * as snapshot from "@backend/db/backupSnapshot";
import { addSupplier, copyBench, leftovers, thisMark, type CopyBench } from "./copyFixtures";
import { runCopy } from "./runCopy";

vi.mock("@backend/db/backupSnapshot", { spy: true });

afterEach(() => {
  vi.restoreAllMocks();
});

const failure = async (bench: CopyBench): Promise<string | null> => {
  const run = await bench.db
    .selectFrom("backup_run")
    .select(["status", "busy", "reason"])
    .where("operation", "=", "copy")
    .orderBy("id", "desc")
    .executeTakeFirstOrThrow();
  expect([run.status, run.busy]).toEqual(["failed", null]);
  return run.reason;
};

const failsWith = async (bench: CopyBench, reason: string): Promise<void> => {
  expect(await runCopy(bench.context, "manual")).toBe("failed");
  expect(await failure(bench)).toBe(reason);
  expect(bench.copies()).toEqual([]);
  expect(leftovers(bench)).toEqual([]);
};

describe("runCopy, when it cannot copy", () => {
  it.each([
    ["another environment", thisMark("2026-12-16T15:00:00.000Z"), { environment: "produccion" as const }],
    ["another app", thisMark("2026-12-16T15:00:00.000Z"), { app: "otra-app" }],
  ])("RF-CF-11: a mark of %s uploads nothing and leaves the problem", async (_, mark, other) => {
    await failsWith(await copyBench({ ...mark, ...other }), "wrongFolder");
  });

  it("RF-CF-11: a folder gone from Drive uploads nothing", async () => {
    const bench = await copyBench();
    bench.drive.files.delete(bench.folderId);
    await failsWith(bench, "folderMissing");
  });

  it("CU-20: without the folder saved, Drive is not connected", async () => {
    const bench = await copyBench();
    await bench.db.updateTable("backup_drive").set({ folder_id: null }).execute();
    await failsWith(bench, "notConnected");
  });

  it("ADR-0048 §8: without the free space of the setting, nothing is built", async () => {
    const bench = await copyBench();
    const asked: string[] = [];
    bench.context.freeSpace = async (dir) => (asked.push(dir), 9.5);
    await failsWith(bench, "noSpace");
    expect(vi.mocked(snapshot.takeSnapshot)).not.toHaveBeenCalled();
    // The disk of the server's data, where the snapshot is built.
    expect(asked).toEqual([bench.dataDir]);
  });

  it("ADR-0048 §4: a snapshot that does not pass the checks is not uploaded", async () => {
    const bench = await copyBench();
    vi.mocked(snapshot.snapshotFacts).mockResolvedValueOnce(null);
    await failsWith(bench, "badDatabase");
  });

  it("ADR-0048 §9.3: a copy Drive did not keep the same goes to the trash, without its .json", async () => {
    const bench = await copyBench();
    bench.drive.changesUploads = true;
    await failsWith(bench, "uploadChanged");
    const trashed = [...bench.drive.files.values()].filter(({ trashed }) => trashed).map(({ name }) => name);
    expect(trashed).toEqual([expect.stringMatching(/-manual\.db\.gz$/)]);
  });

  it("ADR-0048 §9.3: a .json that does not go up takes its .db.gz to the trash", async () => {
    const bench = await copyBench();
    // Google never answers the start of the .json's upload.
    const { fetch } = bench.drive;
    bench.context.google.fetch = async (input, init) =>
      String(init?.body).includes('.json"')
        ? Promise.reject(new TypeError("fetch failed"))
        : fetch(input, init);
    await failsWith(bench, "unreachable");
    expect([...bench.drive.files.values()].filter(({ trashed }) => trashed)).toHaveLength(1);
  });

  it("RF-CF-13: Drive cut by Google is the copy's reason", async () => {
    const bench = await copyBench();
    bench.drive.revoked = true;
    await failsWith(bench, "accessCut");
  });

  it("RF-CF-13: anything else ends the copy as failed, logged, and frees the slot", async () => {
    const bench = await copyBench();
    const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { freeSpace } = bench.context;
    bench.context.freeSpace = () => Promise.reject(new Error("disk gone"));
    await failsWith(bench, "copyFailed");
    expect(logged).toHaveBeenCalledWith("A backup copy failed:", expect.any(Error));
    bench.context.freeSpace = freeSpace;
    expect(await runCopy(bench.context, "manual")).toBe("done");
  });
});

describe("the alerts of a copy (RF-CF-13, ADR-0048 §11.10)", () => {
  const alerts = (bench: CopyBench) =>
    bench.db
      .selectFrom("backup_run")
      .select(["reason", "reason_params"])
      .where("operation", "=", "alert")
      .execute();

  it("RF-CF-13: changes uncopied longer than the setting leave one alert until a copy goes well", async () => {
    const bench = await copyBench();
    await runCopy(bench.context, "closing");
    await addSupplier(bench, "proveedor-1");
    bench.drive.changesUploads = true;
    bench.setNow("2026-12-17T14:59:00.000Z");
    await runCopy(bench.context, "closing");
    expect(await alerts(bench)).toEqual([]);
    bench.setNow("2026-12-17T15:30:00.000Z");
    await runCopy(bench.context, "closing");
    bench.setNow("2026-12-17T18:00:00.000Z");
    await runCopy(bench.context, "closing");
    expect(await alerts(bench)).toEqual([{ reason: "uncopiedChanges", reason_params: '{"hours":24}' }]);
  });

  it("RF-CF-13: a failed copy without changes, or with no good copy before it, says nothing of uncopied changes", async () => {
    const bench = await copyBench();
    bench.drive.changesUploads = true;
    await runCopy(bench.context, "manual");
    bench.drive.changesUploads = false;
    await runCopy(bench.context, "manual");
    bench.drive.changesUploads = true;
    bench.setNow("2026-12-18T15:00:00.000Z");
    await runCopy(bench.context, "manual");
    bench.drive.files.delete(bench.folderId);
    await runCopy(bench.context, "manual");
    expect(await alerts(bench)).toEqual([]);
  });

  it("RF-CF-13: a copy that shrinks past the setting leaves its alert; a small change does not", async () => {
    const bench = await copyBench();
    for (let n = 0; n < 400; n += 1) await addSupplier(bench, `p-${n}`, crypto.randomUUID().repeat(4));
    bench.setNow("2026-12-16T16:00:00.000Z");
    await runCopy(bench.context, "manual");
    await addSupplier(bench, "uno-mas");
    bench.setNow("2026-12-16T17:00:00.000Z");
    await runCopy(bench.context, "manual");
    expect(await alerts(bench)).toEqual([]);
    await bench.db.deleteFrom("supplier").where("id", "like", "p-%").execute();
    bench.setNow("2026-12-16T18:00:00.000Z");
    await runCopy(bench.context, "manual");
    const [alert] = await alerts(bench);
    expect(alert?.reason).toBe("sizeJump");
    expect(JSON.parse(alert?.reason_params ?? "")).toMatchObject({ isSmaller: true });
  });
});

// RF-CF-06, RF-CF-09, ADR-0048 §2, §4 and §9 (plan C9): a copy goes to Drive with only the business data, named for
// its app, environment, time and kind, with its .json; one without changes uploads nothing, but the one made by hand.
import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Database } from "@backend/db/schema";
import type { FakeDriveFile } from "./drive/fakeDriveFiles";
import { addSupplier, copyBench, installId, leftovers, restored, thisMark } from "./copyFixtures";
import { runCopy } from "./runCopy";
import { tableKinds } from "./tableKinds";

afterEach(() => {
  vi.restoreAllMocks();
});

const runs = (bench: Awaited<ReturnType<typeof copyBench>>) =>
  bench.db
    .selectFrom("backup_run")
    .select(["operation", "copy_kind", "status", "busy", "reason", "file_name"])
    .orderBy("id")
    .execute();

describe("runCopy", () => {
  it("RF-CF-06: a copy goes up as .db.gz and .json, checked, with only the business data", async () => {
    const bench = await copyBench();
    bench.setNow("2026-12-20T06:00:30.000Z");
    expect(await runCopy(bench.context, "closing")).toBe("done");
    const [gz, json] = bench.copies() as [FakeDriveFile, FakeDriveFile];
    expect([gz.name, json.name]).toEqual([
      "ferrebress-pruebas-2026-12-20T0600Z-semanal.db.gz",
      "ferrebress-pruebas-2026-12-20T0600Z-semanal.json",
    ]);
    const sha256 = createHash("sha256").update(gz.bytes).digest("hex");
    const run = await bench.db.selectFrom("backup_run").selectAll().executeTakeFirstOrThrow();
    // ADR-0048 §9.4: what backup_run needs to be made again from Drive; a weekly is one of the last 1 in pruebas.
    expect(gz.appProperties).toEqual({ sha256, rawSha256: run.raw_sha256, keepCount: "1" });
    expect(run).toMatchObject({
      status: "done",
      busy: null,
      file_name: gz.name,
      drive_file_id: gz.id,
      sha256,
    });
    expect(run.size_bytes).toBe(gz.bytes.length);
    const manifest = JSON.parse(String(json.bytes)) as Record<string, unknown>;
    expect(manifest).toMatchObject({
      format: 1,
      app: "ferrebress",
      environment: "pruebas",
      installId,
      createdAt: "2026-12-20T06:00:30.000Z",
      sha256,
      sizeBytes: run.size_bytes,
      rawSha256: run.raw_sha256,
      rawBytes: run.raw_bytes,
    });
    expect(manifest["migration"]).toMatch(/^\d{12}_/);
    const copy = restored(gz);
    const tables = (await copy.introspection.getTables()).map(({ name }) => name).sort();
    expect(tables).toEqual((await bench.db.introspection.getTables()).map(({ name }) => name).sort());
    for (const [table, kind] of Object.entries(tableKinds)) {
      const counted = await copy
        .selectFrom(table as keyof Database)
        .select((eb) => eb.fn.countAll<number>().as("n"))
        .executeTakeFirstOrThrow();
      expect((manifest["rows"] as Record<string, number>)[table]).toBe(counted.n);
      if (kind === "technical") expect([table, counted.n]).toEqual([table, 0]);
    }
    expect((manifest["rows"] as Record<string, number>)["authorized_user"]).toBe(1);
    await copy.destroy();
    expect(leftovers(bench)).toEqual([]);
  });

  it("RF-CF-06: the same business data gives the same snapshot though metrics and sessions change; a real change does not", async () => {
    const bench = await copyBench();
    bench.setNow("2026-12-16T15:00:00.000Z");
    await runCopy(bench.context, "manual");
    await bench.db
      .insertInto("metric_hour")
      .values({ name: "catalog.bytes", hour: "2026-12-16T15", count: 1, sum: 5, max: 5, buckets: "[]" })
      .execute();
    await bench.db.deleteFrom("session").execute();
    bench.setNow("2026-12-16T16:00:00.000Z");
    await runCopy(bench.context, "manual");
    await addSupplier(bench, "proveedor-nuevo");
    bench.setNow("2026-12-16T17:00:00.000Z");
    await runCopy(bench.context, "manual");
    const raw = await bench.db.selectFrom("backup_run").select("raw_sha256").orderBy("id").execute();
    expect(raw[0]?.raw_sha256).toBe(raw[1]?.raw_sha256);
    expect(raw[2]?.raw_sha256).not.toBe(raw[1]?.raw_sha256);
  });

  it("RF-CF-09: a scheduled copy without changes uploads nothing; one made by hand goes up anyway", async () => {
    const bench = await copyBench();
    bench.setNow("2026-12-16T15:00:00.000Z");
    expect(await runCopy(bench.context, "frequent")).toBe("done");
    const calls = bench.drive.calls.length;
    bench.setNow("2026-12-16T16:00:00.000Z");
    expect(await runCopy(bench.context, "frequent")).toBe("unchanged");
    expect(bench.drive.calls.slice(calls).some((call) => call.includes("/upload/"))).toBe(false);
    bench.setNow("2026-12-16T17:00:00.000Z");
    expect(await runCopy(bench.context, "manual")).toBe("done");
    // Pruebas keeps no frequent copy once it is not the last good one (ADR-0048 §8): only the manual stays.
    expect(bench.copies().map(({ name }) => name.slice(-12))).toEqual(["manual.db.gz", "-manual.json"]);
    expect((await runs(bench)).map(({ status, busy }) => [status, busy])).toEqual([
      ["done", null],
      ["unchanged", null],
      ["done", null],
    ]);
  });

  it("ADR-0048 §8: with «saltear si no hubo cambios» off, a scheduled copy goes up anyway", async () => {
    const bench = await copyBench();
    await bench.db
      .insertInto("param")
      .values({ id: "backupSkipUnchanged", value_e4: 0, updated_at: "2026-12-16T15:00:00.000Z" })
      .execute();
    await runCopy(bench.context, "closing");
    expect(await runCopy(bench.context, "closing")).toBe("done");
  });

  it("ADR-0048 §2 capa 3: a mark of another install, same app and environment, is accepted and recorded on the run", async () => {
    const otherInstall = "0193f0c0-0000-7000-8000-000000000002";
    const bench = await copyBench({ ...thisMark("2026-12-16T15:00:00.000Z"), installId: otherInstall });
    expect(await runCopy(bench.context, "manual")).toBe("done");
    const ownBench = await copyBench();
    await runCopy(ownBench.context, "manual");
    const recorded = (of: typeof bench) =>
      of.db.selectFrom("backup_run").select("mark_install_id").executeTakeFirstOrThrow();
    expect(await recorded(bench)).toEqual({ mark_install_id: otherInstall });
    expect(await recorded(ownBench)).toEqual({ mark_install_id: null });
  });

  it("RF-CF-09: of two copies at once, only one enters", async () => {
    const bench = await copyBench();
    const outcomes = await Promise.all([
      runCopy(bench.context, "frequent"),
      runCopy(bench.context, "manual"),
    ]);
    expect(outcomes.sort()).toEqual(["busy", "done"]);
    expect(bench.copies()).toHaveLength(2);
  });

  it("ADR-0048 §2: without BACKUP_APP or BACKUP_ENVIRONMENT the copies are not configured, and nothing starts", async () => {
    const bench = await copyBench();
    const env = { ...bench.context.env, BACKUP_ENVIRONMENT: "otro" };
    expect(await runCopy({ ...bench.context, env }, "manual")).toBe("unconfigured");
    expect(
      await runCopy(
        { ...bench.context, env: { ...env, BACKUP_ENVIRONMENT: "pruebas", BACKUP_APP: " " } },
        "manual",
      ),
    ).toBe("unconfigured");
    expect(await runs(bench)).toEqual([]);
    expect(bench.drive.calls).toHaveLength(4);
  });
});

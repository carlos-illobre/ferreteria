// RF-CF-10, ADR-0048 §7, §9.5 and §11.6 (plan C10): after each good copy, the retention, in the invented Drive of C7
// (pruebas: 3 dailies and 1 weekly kept).
import { afterEach, describe, expect, it, vi } from "vitest";
import { addSupplier, copyBench } from "./copyFixtures";
import { alerts, closing, copyRuns, shown, week } from "./retentionFixtures";
import { runCopy } from "./runCopy";
import { trimCopies } from "./trimCopies";

vi.mock("./trimCopies", { spy: true });

afterEach(() => {
  vi.restoreAllMocks();
});

describe("after a good copy", () => {
  it("RF-CF-10: what the retention does not keep goes to Drive's trash, .db.gz and .json, never deleted", async () => {
    const bench = await copyBench();
    await week(bench);
    expect(shown(bench).filter((name) => name.endsWith(".db.gz"))).toEqual([
      "2026-12-21T2315 semanal.db.gz",
      "2026-12-23T2315 diaria.db.gz",
      "2026-12-24T2315 diaria.db.gz",
      "2026-12-25T2315 diaria.db.gz",
    ]);
    const trashed = [...bench.drive.files.values()].filter(({ trashed }) => trashed).map(({ name }) => name);
    expect(trashed).toEqual([
      "ferrebress-pruebas-2026-12-22T2315Z-diaria.db.gz",
      "ferrebress-pruebas-2026-12-22T2315Z-diaria.json",
    ]);
    expect(bench.drive.calls.some((call) => call.startsWith("DELETE"))).toBe(false);
    const runs = await copyRuns(bench);
    expect(runs.map(({ trashed_at }) => trashed_at)).toEqual([
      null,
      "2026-12-25T23:15:00.000Z",
      null,
      null,
      null,
    ]);
  });

  it("RF-CF-10: a failed copy takes nothing out", async () => {
    const bench = await copyBench();
    await week(bench);
    await addSupplier(bench, "proveedor-26");
    bench.drive.full = true;
    bench.setNow("2026-12-26T23:15:00.000Z");
    expect(await runCopy(bench.context, "closing")).toBe("failed");
    expect(shown(bench)).toHaveLength(8);
  });

  it("ADR-0048 §11.6: nothing that is not its own, of its app and environment, is seen or taken out", async () => {
    const bench = await copyBench();
    const own = { mimeType: "application/gzip", appProperties: {}, bytes: Buffer.from("x"), trashed: false };
    const name = "ferrebress-pruebas-2026-12-01T2315Z-diaria.db.gz";
    bench.drive.files.set("resguardo-1", { ...own, id: "resguardo-1", name, parents: ["resguardo"] });
    const other = "otra-app-pruebas-2026-12-01T2315Z-diaria.db.gz";
    bench.drive.files.set("ajeno-1", { ...own, id: "ajeno-1", name: other, parents: [bench.folderId] });
    await week(bench);
    expect(bench.drive.files.get("resguardo-1")?.trashed).toBe(false);
    expect(bench.drive.files.get("ajeno-1")?.trashed).toBe(false);
    expect((await copyRuns(bench)).map(({ file_name }) => file_name?.slice(19, 29))).toEqual([
      "2026-12-21",
      "2026-12-22",
      "2026-12-23",
      "2026-12-24",
      "2026-12-25",
    ]);
  });

  it("ADR-0048 §9: if Drive fails after the copy, the copy stays good, nothing is taken out and an alert stays", async () => {
    const bench = await copyBench();
    for (const day of [21, 22, 23, 24]) await closing(bench, day);
    const oldest = (await copyRuns(bench))[1];
    bench.drive.fail(403, { on: `${String(oldest?.drive_file_id)}?fields=id` });
    expect(await closing(bench, 25)).toBe("done");
    expect(await alerts(bench)).toEqual([{ reason: "driveRefused", reason_params: "{}" }]);
    expect((await copyRuns(bench))[1]?.trashed_at).toBeNull();
    await closing(bench, 26);
    expect((await copyRuns(bench))[1]?.trashed_at).toBe("2026-12-26T23:15:00.000Z");
  });

  it("RF-CF-10: a copy whose .json is no longer in Drive still goes to the trash", async () => {
    const bench = await copyBench();
    for (const day of [21, 22, 23, 24]) await closing(bench, day);
    const json = bench.copies().find(({ name }) => name.endsWith("22T2315Z-diaria.json"));
    bench.drive.files.delete(String(json?.id));
    expect(await closing(bench, 25)).toBe("done");
    expect((await copyRuns(bench))[1]?.trashed_at).toBe("2026-12-25T23:15:00.000Z");
  });

  it("ADR-0048 §9: an error that is not Drive's is not taken for one: the copy ends failed", async () => {
    const bench = await copyBench();
    vi.mocked(trimCopies).mockRejectedValueOnce(new TypeError("bug"));
    vi.spyOn(console, "error").mockReturnValue();
    expect(await closing(bench, 21)).toBe("failed");
  });
});

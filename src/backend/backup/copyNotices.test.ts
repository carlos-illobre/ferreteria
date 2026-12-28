// RF-CF-13, ADR-0048 §7 and §11.6 (plan C10): the notices of the retention, in production, through Avisos por
// permiso: an annual copy deleted soon, told once, also on copies skipped for having no changes; and a new monthly
// or annual copy to copy by hand to resguardo-produccion/.
import { afterEach, describe, expect, it, vi } from "vitest";
import { machineUptime } from "@backend/app/machineUptime";
import { addSupplier, copyBench, copyEnv, thisMark, type CopyBench } from "./copyFixtures";
import type { CopyRequest } from "./copyKind";
import { runCopy } from "./runCopy";

afterEach(() => vi.restoreAllMocks());

const productionBench = async (): Promise<CopyBench> => {
  const bench = await copyBench({ ...thisMark("2026-12-16T15:00:00.000Z"), environment: "produccion" });
  bench.context = { ...bench.context, env: { ...copyEnv, BACKUP_ENVIRONMENT: "produccion" } };
  return bench;
};

const copyAt = (bench: CopyBench, request: CopyRequest, now: string) => {
  bench.setNow(now);
  return runCopy(bench.context, request);
};

const notices = (bench: CopyBench) =>
  bench.db.selectFrom("permission_notice").select(["kind", "params"]).orderBy("created_at").execute();

describe("the notices of the retention", () => {
  it("RF-CF-13: a new annual or monthly copy asks to keep it by hand; a daily does not", async () => {
    const bench = await productionBench();
    expect(await copyAt(bench, "closing", "2027-01-01T23:15:00.000Z")).toBe("done");
    await addSupplier(bench, "proveedor-1");
    await copyAt(bench, "closing", "2027-01-02T23:15:00.000Z");
    await addSupplier(bench, "proveedor-2");
    await copyAt(bench, "closing", "2027-02-01T23:15:00.000Z");
    expect(await notices(bench)).toEqual([
      { kind: "backupSafekeep", params: JSON.stringify({ kind: "anual", environment: "produccion" }) },
      { kind: "backupSafekeep", params: JSON.stringify({ kind: "mensual", environment: "produccion" }) },
    ]);
  });

  it("RF-CF-10: the annual deleted within the notice days is told once, also on a copy without changes", async () => {
    const bench = await productionBench();
    // Years that really pass: no jump of the clock to tell (sureNow).
    vi.spyOn(machineUptime, "seconds").mockImplementation(() => bench.context.clock().getTime() / 1000);
    await copyAt(bench, "closing", "2027-01-01T23:15:00.000Z");
    await bench.db.deleteFrom("permission_notice").execute();
    expect(await copyAt(bench, "frequent", "2036-12-01T14:00:00.000Z")).toBe("unchanged");
    expect(await notices(bench)).toEqual([]);
    expect(await copyAt(bench, "manual", "2036-12-05T13:00:00.000Z")).toBe("done");
    expect(await notices(bench)).toEqual([]);
    expect(await copyAt(bench, "frequent", "2036-12-05T14:00:00.000Z")).toBe("unchanged");
    expect(await copyAt(bench, "frequent", "2036-12-05T16:00:00.000Z")).toBe("unchanged");
    expect(await notices(bench)).toEqual([
      { kind: "backupAnnualSoon", params: JSON.stringify({ year: 2027, days: 28 }) },
    ]);
  });
});

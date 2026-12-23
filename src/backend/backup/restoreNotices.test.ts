// RF-CF-20, ADR-0048 §11.9 and §11.10 (plan C14): the app, starting on a restored database, opens «Se restauró la
// copia…» for whoever has backups.manage, once, and nothing of the restore goes to the audit (ADR-0050 §12).
import { describe, expect, it } from "vitest";
import { noticesOf } from "@backend/app/noticesOf";
import { before, openReady, readyFile, restoreWith } from "./restoreFixtures";
import { benchWithCopies } from "./restoreTestFixtures";
import { restoreNotices } from "./restoreNotices";

const dailyName = "ferrebress-pruebas-2026-12-20T0600Z-manual.db.gz";
const now = new Date("2026-12-21T04:05:00.000Z");

describe("restoreNotices", () => {
  it("RF-CF-20: the restore from the terminal is told at start to backups.manage, once, and is not audited", async () => {
    const bench = await benchWithCopies();
    const audited = Number(
      (
        await bench.db
          .selectFrom("audit_entry")
          .select((eb) => eb.fn.countAll().as("n"))
          .executeTakeFirstOrThrow()
      ).n,
    );
    await restoreWith(bench, ["preparar", dailyName, readyFile(bench), before]);
    const ready = openReady(bench);
    const start = { db: ready, clock: () => now, filesDir: bench.context.filesDir };
    await restoreNotices(start);
    await restoreNotices(start);
    const shown = async (permission: string) =>
      (await noticesOf(ready, { permissions: new Set([permission]), now, places: ["backups"] })).map(
        ({ text }) => text,
      );
    expect(await shown("backups.manage")).toEqual([
      `Se restauró la copia ${dailyName} desde la terminal del servidor.`,
    ]);
    expect(await shown("sales.sell")).toEqual([]);
    const rows = await ready.selectFrom("backup_run").select("is_notified").execute();
    const entries = await ready
      .selectFrom("audit_entry")
      .select((eb) => eb.fn.countAll().as("n"))
      .executeTakeFirstOrThrow();
    await ready.destroy();
    expect(rows).toEqual([{ is_notified: 1 }]);
    expect(Number(entries.n)).toBe(audited);
  });
});

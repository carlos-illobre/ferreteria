// RNF-30: at start, a pending sheet that can no longer be read within the limits is not read again at every start.
import { createHash } from "node:crypto";
import { readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { zipBomb } from "@backend/app/zipBomb";
import { onStart } from "./onStart";
import { listed, listsApp, sheetOf } from "./testLists";

// Each test reads its sheets as the server does, each in a process of its own (readBook, RNF-30): slower than the
// default 5 s under a loaded machine.
describe("a pending sheet that can no longer be read (RNF-30)", { timeout: 20_000 }, () => {
  it("RNF-30: it leaves Planillas by itself, its anomaly closes and its file is deleted", async () => {
    const app = await listsApp();
    await app.importSheet(sheetOf("bulonera", [["B1", "Bulón 1/4", 10]]), { fileName: "Bulonera.xlsx" });
    const bomb = zipBomb();
    const hash = createHash("sha256").update(bomb).digest("hex");
    writeFileSync(join(app.filesDir, `${hash}.xlsx`), bomb);
    await app.db.updateTable("supplier_sheet").set({ file_hash: hash, file_kind: "xlsx" }).execute();
    const next = new Date("2026-12-17T15:00:00.000Z");
    await onStart({ db: app.db, filesDir: app.filesDir, clock: () => next }).then((later) => later());
    expect((await listed(app)).lists).toEqual([]);
    expect(await app.db.selectFrom("anomaly").select(["type", "closed_at"]).execute()).toEqual([
      { type: "sheetWithoutParser", closed_at: next.toISOString() },
    ]);
    expect(readdirSync(app.filesDir)).toEqual([]);
  });
});

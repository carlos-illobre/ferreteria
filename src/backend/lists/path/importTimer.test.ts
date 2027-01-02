// RF-LP-20 RF-LP-21 ADR-0067 §7: the wait after the last answer, whatever happens meanwhile: a restart, a newer list, a failure. Nobody waits here:
// the clock is moved.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as lists from "../importList";
import { onStart } from "../onStart";
import type { ShippedRecipe } from "../shippedRecipes";
import { sheetOf, testRecipe } from "../testLists";
import { importDue, importTimer } from "./importTimer";
import { importWait } from "./importWait";
import { pathNow } from "./pathFixtures";
import { queuedSheets } from "./queuedSheets";
import { answered, at, list, priceOf, startOf } from "./undoFixtures";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("../shippedRecipes", () => ({ shippedRecipes }));

beforeEach(() => {
  shippedRecipes.push(testRecipe("erpa", "ERPA"));
  vi.spyOn(queuedSheets, "onImporting").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  shippedRecipes.splice(0);
});

describe("the wait, whatever happens meanwhile (RF-LP-21)", { timeout: 60_000 }, () => {
  it("RF-LP-21: a restart goes on with what is left of it", async () => {
    const { app, path } = await answered();
    const wake = vi.spyOn(importTimer, "wake").mockImplementation(() => undefined);
    await (
      await onStart(startOf(app, 4))
    )();
    expect(wake).toHaveBeenCalledOnce();
    expect((await pathNow(app, path.sheetId)).step.kind).toBe("importing");
    expect(await importDue(startOf(app, 4))).toBe(6000);
    await importDue(startOf(app, 3600));
    expect(await priceOf(app)).toBe(900);
  });

  it("RF-LP-20: a newer list that came in meanwhile: it asks instead", async () => {
    const { app, path } = await answered();
    importWait.seconds = 0;
    app.setNow(at(5));
    await app.importSheet(sheetOf("erpa", list(2)), { fileName: "ERPA 16-12-2026.csv" });
    await importDue(startOf(app, 11));
    expect((await pathNow(app, path.sheetId)).step.kind).toBe("older");
    expect(await priceOf(app)).toBe(102);
  });

  it("RF-LP-20: the server stopped right after saving it: it is not imported twice", async () => {
    const { app, path } = await answered();
    const before = await app.db
      .selectFrom("sheet_path")
      .selectAll()
      .where("sheet_id", "=", path.sheetId)
      .executeTakeFirstOrThrow();
    // Woken twice at once, once.
    await Promise.all([importDue(startOf(app, 10)), importDue(startOf(app, 10))]);
    await app.db.updateTable("sheet_path").set(before).where("sheet_id", "=", path.sheetId).execute();
    await importDue(startOf(app, 20));
    expect((await pathNow(app, path.sheetId)).step.kind).toBe("imported");
    expect(await app.db.selectFrom("list_import").select("id").execute()).toHaveLength(2);
  });

  it("RF-AN-03: one that breaks is told, changes nothing and may be tried again", async () => {
    const { app, path } = await answered();
    vi.spyOn(lists, "importList").mockRejectedValue(new Error("Broken."));
    await importDue(startOf(app, 10));
    expect((await pathNow(app, path.sheetId)).step).toMatchObject({
      kind: "failed",
      why: "No se pudo importar la planilla.",
    });
    expect(await priceOf(app)).toBe(100);
    const types = await app.db.selectFrom("anomaly").select("type").execute();
    expect(types).toContainEqual({ type: "serverError" });
  });

  it("RF-LP-21: the timer wakes when the next one is due, and tells what breaks", async () => {
    const later = vi.spyOn(globalThis, "setTimeout");
    const { app } = await answered();
    importTimer.wake(startOf(app, 1));
    const call = await vi.waitFor(() => {
      const found = later.mock.calls.find(([, ms]) => ms === 9000);
      if (!found) throw new Error("Not yet.");
      return found;
    });
    // That time passed, though this clock stands still.
    (call[0] as () => void)();
    await vi.waitFor(async () => expect(await priceOf(app)).toBe(900), 20_000);
    // And it is dated by that clock: the next list, a moment later, is newer.
    const dates = await app.db.selectFrom("list_import").select("imported_at").execute();
    expect(
      dates
        .map(({ imported_at }) => imported_at)
        .sort()
        .at(-1),
    ).toBe(at(1));
    vi.spyOn(app.db, "selectFrom").mockImplementationOnce(() => {
      throw new Error("Broken.");
    });
    importTimer.wake(startOf(app, 30));
    await vi.waitFor(async () =>
      expect(await app.db.selectFrom("anomaly").select("type").execute()).toContainEqual({
        type: "serverError",
      }),
    );
  });
});

// RF-LP-20 RF-LP-21 ADR-0067 §7: nothing else is done with a sheet while it is imported, and whoever answered may still import when the wait ends.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { holdOnly } from "@backend/app/permissionFixtures";
import type { ShippedRecipe } from "../shippedRecipes";
import { postJson, testRecipe } from "../testLists";
import { importDue } from "./importTimer";
import { queuedSheets } from "./queuedSheets";
import { answered, priceOf, startOf } from "./undoFixtures";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("../shippedRecipes", () => ({ shippedRecipes }));

beforeEach(() => {
  shippedRecipes.push(testRecipe("erpa", "ERPA"));
  vi.spyOn(queuedSheets, "onImporting").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
  shippedRecipes.splice(0);
});

describe("while it is imported", { timeout: 60_000 }, () => {
  it("RF-LP-20: «Quitar» waits its turn: it is late, and the supplier keeps its list and its sheet", async () => {
    const { app, path } = await answered();
    const [, response] = await Promise.all([
      importDue(startOf(app, 11)),
      app.request("/api/lists/discard", postJson({ sheetId: path.sheetId })),
    ]);
    expect(response.status).toBe(409);
    expect(await priceOf(app)).toBe(900);
    const sheets = await app.db.selectFrom("supplier_sheet").select("state").execute();
    expect(sheets).toEqual([{ state: "current" }]);
  });

  it("RF-LP-21: without the permission by then, its question waits for somebody else", async () => {
    const { app } = await answered();
    await holdOnly(app, ["sell.charge"]);
    await importDue(startOf(app, 11));
    expect(await priceOf(app)).toBe(100);
    const steps = await app.db.selectFrom("sheet_path").select("step").execute();
    expect(steps).toContainEqual({ step: "question" });
  });
});

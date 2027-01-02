// After an import commits (ADR-0029 §3 and §7, RNF-20): the devices hear the catalog changed, and catalog.bytes
// records what a device would download now.
import { afterEach, describe, expect, it, vi } from "vitest";
import { events } from "@backend/app/events";
import type { ShippedRecipe } from "./shippedRecipes";
import { firstRows, listsApp, sheetOf, testRecipe } from "./testLists";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("./shippedRecipes", () => ({ shippedRecipes }));

afterEach(() => {
  shippedRecipes.splice(0);
  vi.restoreAllMocks();
});

// Each test reads its sheets as the server does, each in a process of its own (readBook, RNF-30): slower than the
// default 5 s under a loaded machine.
describe("what an import tells (ADR-0029 §3 and §7)", { timeout: 20_000 }, () => {
  it("ADR-0029 §3: the devices hear the new version once; the same list again changes no row", async () => {
    const sendAll = vi.spyOn(events, "sendAll");
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    const app = await listsApp();
    await app.importSheet(sheetOf("erpa", firstRows));
    await app.importSheet([...sheetOf("erpa", firstRows), [""]]);
    const heard = sendAll.mock.calls.filter(([name]) => name === "catalogChanged");
    expect(heard).toEqual([["catalogChanged", { version: 1 }]]);
  });

  it("RNF-20 catalog.bytes: each import records the size of the full catalog download", async () => {
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    const app = await listsApp();
    await app.importSheet(sheetOf("erpa", firstRows));
    const full = await (await app.request("/api/catalog/full")).arrayBuffer();
    app.setNow("2026-12-16T16:00:00.000Z");
    await app.request("/api/lists/lists");
    await vi.waitFor(async () =>
      expect(
        await app.db
          .selectFrom("metric_hour")
          .select(["count", "sum"])
          .where("name", "=", "catalog.bytes")
          .execute(),
      ).toEqual([{ count: 1, sum: full.byteLength }]),
    );
  });
});

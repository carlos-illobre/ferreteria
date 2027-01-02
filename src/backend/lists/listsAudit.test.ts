// What Planillas leaves in the audit (RF-AU-03, RF-AU-05, RF-AU-10, RF-AU-14; ADR-0050 §1 and §8): one entry per
// import (sending its file is none) with its counts and its supplier, never one per price; the answers and the sheet left pending
// as their own types; the supplier's name only as changed.
import { afterEach, describe, expect, it, vi } from "vitest";
import { shownEntries } from "@backend/app/shownEntryFixtures";
import type { ShippedRecipe } from "./shippedRecipes";
import { firstRows, listsApp, postJson, secondRows, sheetOf, testRecipe } from "./testLists";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("./shippedRecipes", () => ({ shippedRecipes }));

afterEach(() => void shippedRecipes.splice(0));

const supplierIdOf = async (app: Awaited<ReturnType<typeof listsApp>>): Promise<string> =>
  (await app.db.selectFrom("supplier").select("id").where("name", "=", "ERPA").executeTakeFirstOrThrow()).id;

describe("Planillas in the audit", () => {
  it("RF-AU-03, RF-AU-05, RF-AU-14: the first list: one entry, none for its file, with its counts and the new supplier without its name", async () => {
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    const app = await listsApp();
    await app.importSheet(sheetOf("erpa", firstRows));
    const supplierId = await supplierIdOf(app);
    const entries = await shownEntries(app.db);
    // What a first list always asks is an entry each; the last answer is the one that imports it.
    expect(entries.map(({ type }) => type)).toEqual([
      ...["lists.leftWaiting", "lists.answered", "lists.answered", "lists.answered"],
      "lists.imported",
    ]);
    expect(entries.slice(-1)).toMatchObject([
      {
        type: "lists.imported",
        group: "Planillas",
        text: "Importó la lista de un proveedor: 0 precios cambiados y 3 productos nuevos",
        outcome: "done",
        counts: { prices: 0, newProducts: 3 },
        changes: [
          { table: "supplier", kind: "insert", fields: { id: [null, supplierId], name: { changed: true } } },
          { table: "parser_vat", kind: "insert", fields: { is_with_vat: [null, 0] } },
        ],
        targets: [
          {
            kind: "listQuestion",
            name: "¿Los precios de esta lista incluyen IVA? No, sin IVA",
          },
          { kind: "supplier", id: supplierId, name: null },
        ],
      },
    ]);
  });

  it("RF-AU-05: the next list is one entry for all its prices, and its supplier is named though it did not change", async () => {
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    const app = await listsApp();
    await app.importSheet(sheetOf("erpa", firstRows));
    app.setNow("2026-12-17T15:00:00.000Z");
    await app.importSheet(sheetOf("erpa", secondRows));
    const imports = (await shownEntries(app.db)).filter(({ type }) => type === "lists.imported");
    expect(imports).toHaveLength(2);
    expect(imports[1]).toMatchObject({
      text: "Importó la lista de un proveedor: 2 precios cambiados y 2 productos nuevos",
      changes: [],
      targets: [{ kind: "supplier", id: await supplierIdOf(app), name: null }],
    });
  });

  it("RF-AU-05, RF-LP-21: each answer with what was asked and said; the one about VAT with its before and after", async () => {
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    const app = await listsApp();
    await app.importSheet(sheetOf("erpa", firstRows), { isWithVat: true });
    const entries = await shownEntries(app.db);
    expect(entries[1]?.text).toBe(
      "Contestó una pregunta de una planilla: ¿Cuánto cuesta este producto según la planilla? $ 100 (Columna sin título)",
    );
    expect(entries.at(-1)?.changes).toContainEqual({
      table: "parser_vat",
      key: { parser_id: "erpa" },
      kind: "insert",
      fields: { parser_id: [null, "erpa"], is_with_vat: [null, 1] },
    });
  });

  it("RF-AU-05, RF-LP-02: a sheet no parser reads is left pending, as its own type", async () => {
    const app = await listsApp();
    await app.importSheet(sheetOf("nadie", firstRows));
    expect((await shownEntries(app.db))[0]).toMatchObject({
      type: "lists.leftPending",
      text: "Subió una planilla que quedó sin importar",
      outcome: "done",
    });
  });

  it("RF-AU-10: an import of a sheet never sent is not done, with its code", async () => {
    const app = await listsApp();
    const body = { file: `${"a".repeat(64)}.csv`, fileName: "x.csv" };
    expect((await app.request("/api/lists/import", postJson(body))).status).toBe(404);
    expect(await shownEntries(app.db)).toMatchObject([
      { type: "lists.imported", outcome: "rejected", outcomeCode: "sheet_not_found" },
    ]);
  });
});

// The VAT rate of a product: the one its list says, or the one of Administración (RF-LP-05, RF-LP-06, RF-PR-16, ADR-0065).
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ShippedRecipe } from "./shippedRecipes";
import { answer, firstRows as first, listsApp, sheetOf, testRecipe, type ListsApp } from "./testLists";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("./shippedRecipes", () => ({ shippedRecipes }));

afterEach(() => {
  shippedRecipes.splice(0);
});

// Each test reads its sheets as the server does (saveImport.test.ts).
const reading = { timeout: 20_000 };

describe("the VAT rate of a product (RF-LP-06)", reading, () => {
  it("RF-LP-06 ADR-0039 §2: a list that changes it keeps the one before, also with the same price; one that does not, nothing", async () => {
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    const app = await listsApp();
    await app.importSheet(sheetOf("erpa", first));
    const changes = () => app.db.selectFrom("vat_rate_change").select(["product_id", "before_e2"]).execute();
    await app.importSheet([...sheetOf("erpa", first), [""]]);
    expect(await changes()).toEqual([]);
    const { id } = await app.db
      .selectFrom("product")
      .select("id")
      .where("code", "=", "L1")
      .executeTakeFirstOrThrow();
    // As if the list in force had said another one.
    await app.db.updateTable("product").set({ vat_rate_e2: 1050 }).where("id", "=", id).execute();
    // Another rate is asked about first (RF-LP-21).
    const asked = await app.importSheet([...sheetOf("erpa", first), [""], [""]]);
    if (asked.kind === "received") await answer(app, asked.path, "yes");
    expect(await changes()).toEqual([{ product_id: id, before_e2: 1050 }]);
  });

  // A list with no column for it: «null».
  const silent = ({ recipe, ...shipped }: ShippedRecipe): ShippedRecipe => {
    const blocks = recipe.blocks.map((block) => ({
      ...block,
      fields: { ...block.fields, vatRate: { from: { constant: "" } } },
    }));
    const quiet = { ...recipe, blocks };
    return { ...shipped, recipe: quiet, second: quiet };
  };
  const ratesOf = ({ db }: ListsApp) =>
    db.selectFrom("product").select(["vat_rate_e2", "is_vat_general"]).distinct().execute();

  it("RF-LP-05 RF-PR-16: what the list does not say takes Administración's; what it says, wins", async () => {
    shippedRecipes.push(silent(testRecipe("erpa", "ERPA")), testRecipe("said", "ERPA"));
    const app = await listsApp();
    await app.db
      .insertInto("param")
      .values({ id: "vat", value_e4: 105_000, updated_at: "2026-12-16T12:00:00.000Z" })
      .execute();
    await app.importSheet(sheetOf("erpa", first));
    expect(await ratesOf(app)).toEqual([{ vat_rate_e2: 1050, is_vat_general: 1 }]);
    await app.importSheet(sheetOf("said", first));
    expect(await ratesOf(app)).toEqual([{ vat_rate_e2: 2100, is_vat_general: 0 }]);
    const kept = await app.db
      .selectFrom("vat_rate_change")
      .select(["before_e2", "was_vat_general"])
      .distinct()
      .execute();
    expect(kept).toEqual([{ before_e2: 1050, was_vat_general: 1 }]);
  });
});

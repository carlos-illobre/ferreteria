// RF-LP-21 ADR-0067 §5: what of a supplier's list in force the new one is compared with.
import { afterEach, expect, it, vi } from "vitest";
import { inForceLists } from "./inForceLists";
import type { ShippedRecipe } from "./shippedRecipes";
import { firstRows, listsApp, sheetOf, testRecipe } from "./testLists";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("./shippedRecipes", () => ({ shippedRecipes }));
afterEach(() => void shippedRecipes.splice(0));

it("RF-LP-21: the texts its sheet had outside the products; null when it was imported before they were kept", async () => {
  shippedRecipes.push(testRecipe("erpa", "ERPA"));
  const app = await listsApp();
  await app.importSheet([...sheetOf("erpa", firstRows), ["", "Línea hogar"]]);
  expect((await inForceLists(app.db))["ERPA"]?.looseTexts).toEqual(["Línea hogar"]);
  await app.db.updateTable("supplier_sheet").set({ checked: "{}" }).execute();
  expect((await inForceLists(app.db))["ERPA"]?.looseTexts).toBeNull();
}, 30_000);

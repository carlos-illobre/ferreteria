// ADR-0067 §6, RF-LP-20: while the old readers are the control, a sheet that the recipe and its reader read in two ways is not
// imported until a person looks at the differences and decides.
import { afterEach, expect, it, vi } from "vitest";
import type { ImportAnswer } from "@shared/lists/types";
import { sent, waitOf } from "./doubtsFixtures";
import type { ParserContract } from "./parserContract";
import type { ShippedRecipe } from "./shippedRecipes";
import { firstRows, listsApp, sheetOf, testRecipe } from "./testLists";

const { shippedRecipes, parsers } = vi.hoisted(() => ({
  shippedRecipes: [] as ShippedRecipe[],
  parsers: [] as ParserContract[],
}));
vi.mock("./shippedRecipes", () => ({ shippedRecipes }));
vi.mock("./parsers", () => ({ parsers }));
afterEach(() => {
  shippedRecipes.splice(0);
  parsers.splice(0);
});

// Each test reads its sheets as the server does, each in a process of its own (readBook, RNF-30).
it(
  "RF-LP-20: with differences it waits and shows them; «Importar igual» imports what the recipe read",
  { timeout: 20_000 },
  async () => {
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    parsers.push({
      ...{ id: "erpa", codeTitle: "Interno", recognize: () => true },
      parse: () => ({ supplier: "ERPA", isWithVat: false, products: [], unreadRows: 0 }),
    });
    const app = await listsApp();
    const answer = await app.importSheet(sheetOf("erpa", firstRows));
    expect(waitOf(answer)).toMatchObject({
      doubts: ["La receta y el lector de antes no leen lo mismo: 3 diferencias."],
      control: {
        differenceCount: 3,
        differences: [
          { product: "Llave acética 13 mm", what: "Producto", recipe: "$ 100,00", reader: "No está" },
          {},
          {},
        ],
      },
    });
    const { list } = answer as Extract<ImportAnswer, { kind: "unread" }>;
    expect(await sent(app, list, true)).toMatchObject({
      kind: "imported",
      list: { control: { differenceCount: 3 } },
    });
  },
);

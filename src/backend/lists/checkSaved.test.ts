// RF-LP-09 RF-LP-22 ADR-0067 §5: what was saved is compared with the sheet before it stays: if one datum differs, nothing is. And a code without the zeros
// a program lost is the same product.
import { afterEach, describe, expect, it, vi } from "vitest";
import * as fields from "./listProductRow";
import type { ShippedRecipe } from "./shippedRecipes";
import { listsApp, sheetOf, testRecipe, type ListsApp, type TestRow } from "./testLists";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("./shippedRecipes", () => ({ shippedRecipes }));

afterEach(() => {
  shippedRecipes.splice(0);
  vi.restoreAllMocks();
});

const rows: TestRow[] = [
  ["00101", "Martillo", 1234.5],
  ["A2", "Pinza", 20],
];
const started = async (): Promise<ListsApp> => {
  shippedRecipes.push(testRecipe("erpa", "ERPA"));
  return listsApp();
};
const products = ({ db }: ListsApp) =>
  db.selectFrom("product").select(["id", "code", "list_price_e4"]).orderBy("code").execute();

describe("what was saved of a list (RF-LP-22)", { timeout: 30_000 }, () => {
  it("RF-LP-22: a price saved wrong leaves everything as it was", async () => {
    const app = await started();
    await app.importSheet(sheetOf("erpa", rows));
    const before = await products(app);
    const real = fields.listFields;
    vi.spyOn(fields, "listFields").mockImplementation((...given) => {
      const row = real(...given);
      return row.code === "A2" ? { ...row, list_price_e4: Number(row.list_price_e4) * 10 } : row;
    });
    app.setNow("2026-12-17T15:00:00.000Z");
    const next = rows.map(([code, name, price]): TestRow => [code, name, price + 1]);
    expect(await app.importSheet(sheetOf("erpa", next))).toMatchObject({ code: "server_failure" });
    expect(await products(app)).toEqual(before);
  });

  it("RF-LP-09: «101» is «00101» without its zeros: the same product, with the code of the new list", async () => {
    const app = await started();
    await app.importSheet(sheetOf("erpa", rows));
    const [before] = await products(app);
    app.setNow("2026-12-17T15:00:00.000Z");
    const answer = await app.importSheet(
      sheetOf("erpa", [
        ["101", "Martillo", 1300],
        ["A2", "Pinza", 20],
      ]),
    );
    expect(answer.kind).toBe("imported");
    const after = await products(app);
    expect(after).toHaveLength(2);
    expect(after[0]).toEqual({ id: before?.id, code: "101", list_price_e4: 13_000_000 });
  });
});

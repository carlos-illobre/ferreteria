// RF-LP-20 ADR-0067 §5: a list that could be read but leaves doubts waits, and the prices in force stay as they were.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ShippedRecipe } from "./shippedRecipes";
import { appWith, lastImport, rows, sheetAnomalies, waitOf } from "./doubtsFixtures";
import { sheetOf } from "./testLists";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("./shippedRecipes", () => ({ shippedRecipes }));

afterEach(() => void shippedRecipes.splice(0));

// Each test reads its sheets as the server does, each in a process of its own (readBook, RNF-30): slower than the
// default 5 s under a loaded machine.
describe("a list that leaves doubts (RF-LP-20)", { timeout: 20_000 }, () => {
  it("RF-LP-20: one like the one before is imported alone", async () => {
    const app = await appWith();
    const answer = await app.importSheet(
      sheetOf(
        "acme",
        rows((price) => price * 1.1),
      ),
      { fileName: "lista 15-12-2026.csv" },
    );
    expect(answer).toMatchObject({ kind: "imported", changedCount: 20 });
  });

  it.each<[string, (string | number)[][], string, string[]]>([
    [
      "a column nobody knew",
      [["acme", "Código", "Precio x 5"], ...rows()],
      "lista.csv",
      ["Tiene una columna nueva, «Precio x 5», que no se va a leer."],
    ],
    [
      "two columns nobody knew, in a file older than the one in force",
      [["acme", "Código", "A", "B"], ...rows()],
      "lista 9-12-2026.csv",
      [
        "Tiene columnas nuevas, «A», «B», que no se van a leer.",
        "Es del 09/12 y la lista vigente es del 10/12: es más vieja.",
      ],
    ],
    [
      "most of the codes gone",
      sheetOf("acme", rows(undefined, 15)),
      "lista.csv",
      ["De los 20 productos de la lista vigente trae 15: el resto quedaría discontinuado."],
    ],
    [
      "most prices down",
      sheetOf(
        "acme",
        rows((price, at) => (at < 11 ? price * 0.9 : price * 1.1)),
      ),
      "lista.csv",
      ["Bajan 11 de los 20 precios que cambian."],
    ],
    [
      "prices far from the usual",
      sheetOf(
        "acme",
        rows((price, at) => (at < 10 ? price * 12 : price)),
      ),
      "lista.csv",
      ["10 productos con un cambio de precio de más del 50 %."],
    ],
  ])(
    "RF-LP-20: %s: it waits and says why; the prices in force stay",
    async (...[, sheet, fileName, doubts]) => {
      const app = await appWith();
      const answer = await app.importSheet(sheet, { fileName });
      expect(waitOf(answer)).toEqual({ supplier: "Acme", doubts });
      expect(answer).toMatchObject({ kind: "unread", list: { state: "pending", supplier: null } });
      expect(await lastImport(app)).toBe(1);
      expect(await sheetAnomalies(app)).toEqual([]);
    },
  );

  it("RF-LP-20: one already imported, after which a newer one came, is an old one", async () => {
    const app = await appWith("lista.csv");
    await app.importSheet(
      sheetOf(
        "acme",
        rows((price) => price + 1),
      ),
      { fileName: "lista.csv" },
    );
    expect(
      waitOf(await app.importSheet(sheetOf("acme", rows()), { fileName: "otra vez.csv" }))?.doubts,
    ).toEqual([
      "Ya se importó el 16/12 y después entró una más nueva.",
      "Bajan 20 de los 20 precios que cambian.",
    ]);
  });

  it("RF-LP-20: the sheet in force again: nothing is done, and it says it is the same", async () => {
    const app = await appWith();
    const answer = await app.importSheet(sheetOf("acme", rows()), { fileName: "otro nombre.csv" });
    expect(answer).toMatchObject({
      kind: "unread",
      isSame: true,
      list: { supplier: "Acme", state: "current" },
    });
    expect(await lastImport(app)).toBe(1);
  });
});

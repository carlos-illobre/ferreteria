// RF-LP-04, RF-LP-06: a pending sheet a new parser reads at start, with no VAT answer for its format yet, is never
// imported on a guess: it waits and Planillas asks; the answer imports it in its own row.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ImportAnswer, VatQuestion } from "@shared/lists/types";
import { realTime } from "@backend/app/sureClockFixtures";
import { onStart } from "./onStart";
import type { ShippedRecipe } from "./shippedRecipes";
import { listed, listsApp, postJson, sheetOf, testRecipe, type ListsApp } from "./testLists";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("./shippedRecipes", () => ({ shippedRecipes }));

afterEach(() => {
  shippedRecipes.splice(0);
  vi.restoreAllMocks();
});

// Uploaded while no parser knew it; the parser, deployed the next day, does not know the VAT.
const waitingApp = async (): Promise<ListsApp> => {
  const time = realTime();
  const app = await listsApp();
  await app.importSheet(sheetOf("bulonera", [["B1", "Bulón 1/4", 10]]), { fileName: "Precios Bulonera.csv" });
  shippedRecipes.push(testRecipe("bulonera", "Bulonera", null));
  const next = "2026-12-17T15:00:00.000Z";
  time.pass(24);
  app.setNow(next);
  await onStart({ db: app.db, filesDir: app.filesDir, clock: () => new Date(next) });
  return app;
};
const anomalies = (app: ListsApp) => app.db.selectFrom("anomaly").select(["type", "closed_at"]).execute();

// Each test reads its sheets as the server does, each in a process of its own (readBook, RNF-30): slower than the
// default 5 s under a loaded machine.
describe("a pending sheet whose VAT nobody answered (RF-LP-04, RF-LP-06)", { timeout: 20_000 }, () => {
  it("RF-LP-04, RF-LP-06: without a previous answer it stays pending and Planillas asks", async () => {
    const app = await waitingApp();
    const data = await listed(app);
    expect(data.lists).toMatchObject([{ state: "pending", vat: null }]);
    expect(data.vatQuestion).toMatchObject({
      supplier: "Bulonera",
      file: "Precios Bulonera.csv",
      readCount: 1,
      previousHasVat: null,
      upload: expect.stringMatching(/\.csv$/),
    });
    expect(await anomalies(app)).toEqual([{ type: "sheetWithoutParser", closed_at: null }]);
  });

  it("RF-LP-04, RF-LP-06: answered, it is imported in its own row and its anomaly closes", async () => {
    const app = await waitingApp();
    const { upload, file } = (await listed(app)).vatQuestion as VatQuestion;
    const response = await app.request(
      "/api/lists/import",
      postJson({ file: upload, fileName: file, isWithVat: true }),
    );
    const answer = (await response.json()) as Extract<ImportAnswer, { kind: "imported" }>;
    expect(answer.data.lists).toEqual([
      expect.objectContaining({
        supplier: "Bulonera",
        state: "new",
        vat: { label: "Con IVA", source: "respondido al importar" },
      }),
    ]);
    expect(answer.data.vatQuestion).toBeNull();
    expect(await anomalies(app)).toEqual([
      { type: "sheetWithoutParser", closed_at: "2026-12-17T15:00:00.000Z" },
    ]);
    expect(await app.db.selectFrom("parser_vat").select("is_with_vat").execute()).toEqual([
      { is_with_vat: 1 },
    ]);
  });

  it("RF-LP-04: if its recipe is taken out again, nothing is asked", async () => {
    const app = await waitingApp();
    await app.db.deleteFrom("list_recipe").execute();
    expect((await listed(app)).vatQuestion).toBeNull();
  });
});

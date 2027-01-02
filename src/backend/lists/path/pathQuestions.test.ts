// CU-04 RF-LP-03 RF-LP-21 ADR-0067 §7: whose list it is, another product of the same question, and what is no answer.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AnswerSheet } from "@shared/lists/sheetPathTypes";
import type { ShippedRecipe } from "../shippedRecipes";
import { listsApp, sheetOf, testRecipe, type ListsApp, type TestRow } from "../testLists";
import { pathNow, pathOf, questionOf, say, sayAs, sendSheet, unknownRows } from "./pathFixtures";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("../shippedRecipes", () => ({ shippedRecipes }));

beforeEach(() => void vi.stubEnv("AI_READER", "invented"));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  shippedRecipes.splice(0);
});

const reading = { timeout: 60_000 };
const list = (length = 12): TestRow[] =>
  Array.from({ length }, (_, at): TestRow => [`L${at}`, `Artículo ${at}`, 100 + ((at * 37) % 90) * 3]);

const withList = async (isWithVat: boolean | null = false): Promise<ListsApp> => {
  shippedRecipes.push(testRecipe("erpa", "ERPA", isWithVat));
  const app = await listsApp();
  expect((await app.importSheet(sheetOf("erpa", list()))).kind).toBe("imported");
  app.setNow("2026-12-17T15:00:00.000Z");
  return app;
};

describe("the questions of the path", reading, () => {
  it("RF-LP-03: the suppliers whose name is in the file's are offered; the one written is the one there is, whatever its capitals", async () => {
    const app = await withList();
    await app.db
      .insertInto("supplier")
      .values({ id: "sur", name: "Sur", created_at: "2026-12-16T12:00:00.000Z" })
      .execute();
    const { sheetId } = await sendSheet(app, unknownRows());
    await say(app, sheetId, "Gremio");
    await vi.waitFor(
      async () => expect((await questionOf(app, sheetId)).ask).toContain("proveedor es"),
      20_000,
    );
    expect((await questionOf(app, sheetId)).options).toMatchObject([
      { text: "Sur", note: "Ya tiene lista o productos" },
    ]);
    expect((await say(app, sheetId, { kind: "other", text: " SUR " })).supplier).toBe("Sur");
    // «Ninguno de estos» twice, of a price: the recipe is written again.
    const none = { kind: "other", text: "No está" } as const;
    await say(app, sheetId, none);
    expect((await say(app, sheetId, none)).step.kind).toBe("queued");
  });

  it("RF-LP-21: a cell with a title is found by it; «Ninguno de estos» only where it is offered", async () => {
    const app = await withList();
    const rows = list().map((row, at) =>
      at < 1 ? [row[0], row[1], "consultar", "", "", 95] : row,
    ) as never as TestRow[];
    const { sheetId } = pathOf(
      await app.importSheet([
        ["erpa", "Código", "", "", "", "Contado"],
        ...sheetOf("erpa", rows).slice(1),
        ["", "Taladro", 500],
      ]),
    );
    const answer = async (said: AnswerSheet["answer"]): Promise<Response> =>
      sayAs(app, { sheetId, questionId: (await questionOf(app, sheetId)).id, answer: said });
    expect((await questionOf(app, sheetId)).ask).toBe("¿Estas filas son productos?");
    expect((await answer({ kind: "other", text: "Mitad y mitad" })).status).toBe(400);
    await say(app, sheetId, "títulos o notas");
    expect((await answer({ kind: "cell", tab: "Sheet1", row: 2, column: 5 })).status).toBe(200);
    const { work } = await app.db
      .selectFrom("sheet_path")
      .select("work")
      .where("sheet_id", "=", sheetId)
      .executeTakeFirstOrThrow();
    expect(JSON.parse(work).rulings.at(-1).choice).toEqual({ kind: "cell", title: "Contado", column: 5 });
  });

  it("RF-LP-21: another product of the same question; one that is no number is the first", async () => {
    const app = await withList();
    const rows = list().map((row, at) =>
      at < 3 ? [row[0], row[1], "consultar", "", "", 95 + at] : row,
    ) as never as TestRow[];
    const { sheetId } = pathOf(await app.importSheet(sheetOf("erpa", rows)));
    const nameOf = async (product: number): Promise<unknown> => (await pathNow(app, sheetId, product)).step;
    expect(await nameOf(1)).toMatchObject({ question: { product: { name: "Artículo 1" } } });
    expect(await nameOf(3)).toMatchObject({ question: { product: { name: "Artículo 0" } } });
    expect(await nameOf(NaN)).toMatchObject({ question: { product: { name: "Artículo 0" } } });
    const wrong = {
      sheetId,
      questionId: (await questionOf(app, sheetId)).id,
      answer: { kind: "option", id: "x" },
    } as const;
    expect((await sayAs(app, wrong)).status).toBe(400);
    // Without a title over it, its place.
    const { id: questionId } = await questionOf(app, sheetId);
    const cell = { kind: "cell" as const, tab: "Sheet1", row: 2, column: 5 };
    expect((await sayAs(app, { sheetId, questionId, answer: cell })).status).toBe(200);
  });
});

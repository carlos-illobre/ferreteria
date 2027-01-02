// CU-04 RF-LP-04 RF-LP-20 RNF-30: the same sheet sent twice, one in force nobody of the shop uploaded, and what fails while it is read.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ImportAnswer } from "@shared/lists/types";
import { ApiError } from "@modules/request-guard/server/apiError";
import * as apart from "./apart/readApart";
import { started } from "./onStartFixtures";
import { parsers } from "./parsers";
import { readerList } from "./readerList";
import type { ShippedRecipe } from "./shippedRecipes";
import { csvOf, firstRows, listsApp, postJson, sheetOf, testRecipe, type ListsApp } from "./testLists";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("./shippedRecipes", () => ({ shippedRecipes }));

afterEach(() => {
  shippedRecipes.splice(0);
  vi.restoreAllMocks();
});

const rows = sheetOf("erpa", firstRows);
const send = async (app: ListsApp): Promise<Response> => {
  const { file } = (await (await app.upload(csvOf(rows))).json()) as { file: string };
  return app.request("/api/lists/import", postJson({ file, fileName: "lista.csv" }));
};
const sheets = ({ db }: ListsApp) => db.selectFrom("supplier_sheet").select("state").execute();

describe("a sheet sent again", { timeout: 30_000 }, () => {
  it("RF-LP-20: waiting, sent twice at once, it is one row", async () => {
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    const app = await listsApp();
    const answers = await Promise.all([send(app), send(app)]);
    expect(answers.map(({ status }) => status)).toEqual([200, 200]);
    expect(await sheets(app)).toEqual([{ state: "pending" }]);
  });

  it("RF-LP-20: in force, imported by itself at start: it says nobody's name", async () => {
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    const app = await listsApp();
    await app.importSheet(rows);
    await app.db.updateTable("sheet_path").set({ user_id: null }).execute();
    expect(await (await send(app)).json()).toMatchObject({ kind: "same", inForce: { by: null } } satisfies
      Partial<ImportAnswer> | object);
  });

  it("RNF-30: one that fails to be read leaves nothing if it is new, and stays if it was waiting", async () => {
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    const app = await listsApp();
    const spy = vi.spyOn(apart, "readApart").mockRejectedValue(new ApiError(400, "sheet_unreadable", "No."));
    expect((await send(app)).status).toBe(400);
    expect(await sheets(app)).toEqual([]);
    spy.mockRestore();
    await send(app);
    vi.spyOn(apart, "readApart").mockRejectedValue(new ApiError(400, "sheet_unreadable", "No."));
    expect((await send(app)).status).toBe(400);
    expect(await sheets(app)).toEqual([{ state: "pending" }]);
  });

  it("RF-LP-04 RF-AN-05: one that breaks at start goes to Anomalías and stays", async () => {
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    const app = await listsApp();
    await send(app);
    vi.spyOn(apart, "readApart").mockRejectedValue(new Error("Broken."));
    await started(app);
    expect(await sheets(app)).toEqual([{ state: "pending" }]);
    expect(await app.db.selectFrom("anomaly").select("type").execute()).toContainEqual({
      type: "serverError",
    });
  });

  it("RF-LP-04: one left by a version before this path goes on from its start", async () => {
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    const app = await listsApp();
    await send(app);
    await app.db.deleteFrom("sheet_path").execute();
    await started(app);
    expect(await app.db.selectFrom("sheet_path").select("step").execute()).toEqual([{ step: "question" }]);
  });
});

it("ADR-0067 §6: an old reader that fails is no second reading", () => {
  vi.spyOn(parsers[0] as (typeof parsers)[number], "recognize").mockImplementation(() => {
    throw new Error("Broken.");
  });
  expect(readerList([], "lista.xlsx")).toBeNull();
});

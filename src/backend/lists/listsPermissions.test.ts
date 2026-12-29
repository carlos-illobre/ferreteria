// RF-VP-05 RF-VP-30 RF-VP-31, ADR-0059 §7: «Ver las planillas» on its own shows the lists and nothing else; whoever
// already had «Listas de precios» loses nothing.
import { afterEach, describe, expect, it, vi } from "vitest";
import { holdOnly } from "@backend/app/permissionFixtures";
import type { ParserContract } from "./parserContract";
import {
  csvOf,
  firstRows,
  listed,
  listsApp,
  postJson,
  secondRows,
  sheetOf,
  testParser,
  type ListsApp,
} from "./testLists";

const { parsers } = vi.hoisted(() => ({ parsers: [] as ParserContract[] }));
vi.mock("./parsers", () => ({ parsers }));

afterEach(() => void parsers.splice(0));

const withTwoImports = async (): Promise<ListsApp> => {
  parsers.push(testParser("erpa", "ERPA"));
  const app = await listsApp();
  await app.importSheet(sheetOf("erpa", firstRows));
  await app.importSheet(sheetOf("erpa", secondRows));
  return app;
};

describe("the permissions of Planillas", { timeout: 20_000 }, () => {
  it("RF-VP-31: with «Ver las planillas» only, the lists without their files nor the imports", async () => {
    const app = await withTwoImports();
    const whole = await listed(app);
    expect(whole.pastImports).toHaveLength(1);
    await holdOnly(app, ["lists.view"]);
    const [{ fileUrl, ...list }] = whole.lists as [(typeof whole.lists)[number]];
    expect(fileUrl).toBeDefined();
    expect(await listed(app)).toEqual({
      lists: [list],
      pastImports: [],
      lastImport: null,
      vatQuestion: null,
    });
  });

  it("RF-VP-05: with it alone, no upload, no import, no download and no history", async () => {
    const app = await withTwoImports();
    const file = (await listed(app)).lists[0]?.fileUrl as string;
    await holdOnly(app, ["lists.view"]);
    const sheet = { file: `${"a".repeat(64)}.csv`, fileName: "x.csv", isWithVat: null };
    const answers = await Promise.all([
      app.upload(csvOf([["erpa"]])),
      app.request("/api/lists/import", postJson(sheet)),
      app.request(file),
      app.request("/api/price-history/history"),
    ]);
    expect(answers.map(({ status }) => status)).toEqual([403, 403, 403, 403]);
  });

  it("RF-VP-30: a role that had only «Listas de precios» sees all it saw", async () => {
    const app = await withTwoImports();
    const before = await listed(app);
    await holdOnly(app, ["lists.import"]);
    expect(await listed(app)).toEqual(before);
  });

  it("RF-VP-05: without either, nothing", async () => {
    const app = await listsApp();
    await holdOnly(app, ["products.view"]);
    expect((await app.request("/api/lists/lists")).status).toBe(403);
  });
});

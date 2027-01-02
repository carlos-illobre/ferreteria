// CU-04 RF-LP-02 RF-LP-20 RF-LP-21 ADR-0067 §7: what a person decides of a sheet on its way besides answering: one read by the old
// reader, and the recipe written again.
import { readdirSync, readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SheetPath } from "@shared/lists/sheetPathTypes";
import type { ShippedRecipe } from "../shippedRecipes";
import { listed, listsApp, postJson, type ListsApp } from "../testLists";
import { pathNow, pathOf, questionOf, say, sayAll, sendSheet, unknownRows, until } from "./pathFixtures";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("../shippedRecipes", () => ({ shippedRecipes }));

beforeEach(() => void vi.stubEnv("AI_READER", "invented"));
afterEach(() => {
  vi.unstubAllEnvs();
  shippedRecipes.splice(0);
});

const reading = { timeout: 60_000 };
const decide = async (app: ListsApp, sheetId: string, decision: string): Promise<SheetPath> =>
  (await app.request("/api/lists/decide", postJson({ sheetId, decision }))).json() as Promise<SheetPath>;
describe("the recipe (RF-LP-02)", reading, () => {
  it("ADR-0067 §6: without the key, «Importar con el lector de antes», with the questions of any first list", async () => {
    vi.stubEnv("AI_READER", "");
    const app = await listsApp();
    const file = "Lista 3GE 26-08-26.xlsx";
    const answer = await app.importFile(readFileSync(`docs/analisis/muestras/${file}`), { fileName: file });
    const { sheetId, step } = pathOf(answer);
    expect(step).toMatchObject({ kind: "noKey", canUseReader: true });
    expect((await decide(app, sheetId, "redo")).step.kind).toBe("noKey");
    expect((await decide(app, sheetId, "reader")).step.kind).toBe("question");
    const done = await app.goOn(await pathNow(app, sheetId), { isWithVat: true });
    expect(done).toMatchObject({ kind: "imported", list: { supplier: "3GE" } });
    expect(await app.db.selectFrom("list_recipe").select("id").execute()).toEqual([]);
  });

  it("RF-LP-02: «Rehacer la receta» works over a copy: the list and its recipe stay until the new one reads it all", async () => {
    const app = await listsApp();
    const { sheetId } = await sendSheet(app, unknownRows());
    await say(app, sheetId, "Gremio");
    await vi.waitFor(
      async () => expect((await questionOf(app, sheetId)).ask).toContain("proveedor es"),
      20_000,
    );
    await say(app, sheetId, "Sur");
    await sayAll(app, sheetId);
    const redo = (sent: string) => app.request("/api/lists/redoRecipe", postJson({ sheetId: sent }));
    expect((await redo("otra")).status).toBe(404);
    const again = (await (await redo(sheetId)).json()) as SheetPath;
    expect(again).toMatchObject({ supplier: "Sur", step: { kind: "queued", isFirstTime: false } });
    await until(app, again.sheetId, "question");
    // Another copy taken out leaves the file of the list in force.
    const other = (await (await redo(sheetId)).json()) as SheetPath;
    await app.request("/api/lists/discard", postJson({ sheetId: other.sheetId }));
    expect(readdirSync(app.filesDir)).toHaveLength(1);
    expect((await listed(app)).lists.find((one) => one.sheetId === sheetId)).toBeDefined();
    await say(app, again.sheetId, "Gremio");
    await vi.waitFor(
      async () => expect((await questionOf(app, again.sheetId)).ask).toContain("Cuánto cuesta"),
      20_000,
    );
    expect((await sayAll(app, again.sheetId)).step.kind).toBe("imported");
    const recipes = await app.db
      .selectFrom("list_recipe")
      .select(["version", "state"])
      .orderBy("version")
      .execute();
    expect(recipes).toEqual([
      { version: 1, state: "previous" },
      { version: 2, state: "current" },
    ]);
  });
});

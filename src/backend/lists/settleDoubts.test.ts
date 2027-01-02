// RF-LP-20 ADR-0067 §5: what a person decides of a list that leaves doubts: «Importar igual» or «No importar».
import { existsSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ImportAnswer, SupplierList } from "@shared/lists/types";
import { appWith, lastImport, rows, sent, sheetAnomalies, waitOf } from "./doubtsFixtures";
import { onStart } from "./onStart";
import type { ShippedRecipe } from "./shippedRecipes";
import { listed, postJson, sheetOf, testRecipe } from "./testLists";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("./shippedRecipes", () => ({ shippedRecipes }));

afterEach(() => void shippedRecipes.splice(0));

// Each test reads its sheets as the server does (importDoubts.test.ts).
describe("settling the doubts of a list (RF-LP-20)", { timeout: 20_000 }, () => {
  it("RF-LP-20: «Importar igual» imports it in its own row, and its new column is no doubt the next time", async () => {
    const app = await appWith();
    const sheet = (change: number) => [["acme", "Código", "Precio x 5"], ...rows((price) => price + change)];
    const answer = await app.importSheet(sheet(1), { fileName: "lista.csv" });
    const { list } = answer as Extract<ImportAnswer, { kind: "unread" }>;
    expect(await sent(app, list, true)).toMatchObject({ kind: "imported", changedCount: 20 });
    const types = await app.db.selectFrom("audit_entry").select("type").orderBy("seq").execute();
    expect(types.map(({ type }) => type).slice(-2)).toEqual(["lists.leftWaiting", "lists.importedSure"]);
    expect((await listed(app)).lists).toMatchObject([
      { supplier: "Acme", state: "new", sheetId: list.sheetId },
    ]);
    expect((await listed(app)).lists[0]?.wait).toBeUndefined();
    const { answers } = await app.db.selectFrom("list_recipe").select("answers").executeTakeFirstOrThrow();
    expect(JSON.parse(answers)).toEqual([
      { kind: "columnsNotUsed", columns: ["Precio x 5"], userId: app.userId, at: "2026-12-17T15:00:00.000Z" },
    ]);
    expect(await app.importSheet(sheet(2), { fileName: "lista.csv" })).toMatchObject({ kind: "imported" });
  });

  it("RF-LP-20: without «Importar igual», or if another list came in meanwhile, it asks again", async () => {
    const app = await appWith();
    const old = sheetOf(
      "acme",
      rows((price) => price - 1),
    );
    const { list } = (await app.importSheet(old, { fileName: "lista.csv" })) as Extract<
      ImportAnswer,
      { kind: "unread" }
    >;
    expect(waitOf(await sent(app, list, false))?.doubts).toEqual(["Bajan 20 de los 20 precios que cambian."]);
    await app.importSheet(sheetOf("acme", rows(undefined, 19)), { fileName: "lista 16-12-2026.csv" });
    expect(waitOf(await sent(app, list, true))?.doubts).toEqual(["Bajan 19 de los 19 precios que cambian."]);
    expect(await lastImport(app)).toBe(2);
  });

  it("RF-LP-06 RF-LP-20: settled the doubts, the question about VAT comes after, and does not bring them back", async () => {
    const app = await appWith("lista.csv", null);
    await app.db.deleteFrom("parser_vat").execute();
    const sheet = [["acme", "Código", "Nueva"], ...rows()];
    const waiting = (await app.importSheet(sheet)) as Extract<ImportAnswer, { kind: "unread" }>;
    expect(waiting.data.vatQuestion).toBeNull();
    expect(await sent(app, waiting.list, true)).toMatchObject({ kind: "vat" });
    // Left for later: Planillas still asks it.
    const { vatQuestion } = await listed(app);
    expect(vatQuestion).toMatchObject({ supplier: "Acme", readCount: 20 });
    const body = { file: vatQuestion?.upload, fileName: "lista.csv", isWithVat: false };
    expect(await (await app.request("/api/lists/import", postJson(body))).json()).toMatchObject({
      kind: "imported",
    });
  });

  it("RF-LP-20: «No importar» takes it away with its file; once it is imported it can not", async () => {
    const app = await appWith();
    const { list } = (await app.importSheet(sheetOf("acme", rows(undefined, 5)))) as Extract<
      ImportAnswer,
      { kind: "unread" }
    >;
    const discard = (sheetId: unknown) => app.request("/api/lists/discard", postJson({ sheetId }));
    const response = await discard(list.sheetId);
    expect(((await response.json()) as { lists: SupplierList[] }).lists).toMatchObject([
      { state: "current" },
    ]);
    expect(existsSync(join(app.filesDir, String(list.fileUrl).replace("/api/files/", "")))).toBe(false);
    expect((await discard((await listed(app)).lists[0]?.sheetId)).status).toBe(409);
  });

  it("ADR-0026 §6: «No importar» one whose file another sheet has leaves the file", async () => {
    const app = await appWith();
    const { list } = (await app.importSheet(sheetOf("acme", rows(undefined, 5)))) as Extract<
      ImportAnswer,
      { kind: "unread" }
    >;
    const file = String(list.fileUrl).replace("/api/files/", "");
    await app.db
      .updateTable("supplier_sheet")
      .set({ file_hash: file.slice(0, 64) })
      .where("state", "=", "current")
      .execute();
    await app.request("/api/lists/discard", postJson({ sheetId: list.sheetId }));
    expect(existsSync(join(app.filesDir, file))).toBe(true);
  });

  it("RF-LP-04 RF-LP-20: at start it goes on waiting; one nobody could read, now read with doubts, closes its anomaly", async () => {
    const app = await appWith();
    await app.importSheet(sheetOf("nueva", rows()), { fileName: "nueva.csv" });
    await app.importSheet(sheetOf("acme", rows(undefined, 5)), { fileName: "lista.csv" });
    const next = testRecipe("nueva", "Acme");
    shippedRecipes.push({ ...next, columns: ["nueva"] });
    await onStart({ db: app.db, filesDir: app.filesDir, clock: () => new Date("2026-12-18T15:00:00.000Z") });
    const waiting = (await listed(app)).lists.filter(({ state }) => state === "pending");
    expect(waiting.map(({ file, wait }) => [file, wait?.doubts.length])).toEqual(
      expect.arrayContaining([
        ["nueva.csv", 1],
        ["lista.csv", 1],
      ]),
    );
    expect(await sheetAnomalies(app)).toEqual([{ closed_at: "2026-12-18T15:00:00.000Z" }]);
  });
});

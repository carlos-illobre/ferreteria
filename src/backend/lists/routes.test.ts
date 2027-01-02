// The requests of Planillas (ADR-0028, ADR-0043 §5): the empty screen, uploads, bad bodies and idempotency.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ShippedRecipe } from "./shippedRecipes";
import { csvOf, firstRows as first, listed, listsApp, postJson, sheetOf, testRecipe } from "./testLists";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("./shippedRecipes", () => ({ shippedRecipes }));

afterEach(() => void shippedRecipes.splice(0));

describe("the requests (ADR-0028, ADR-0043 §5)", () => {
  it("CU-04: nothing imported yet", async () => {
    const app = await listsApp();
    expect(await listed(app)).toEqual({ lists: [], pastImports: [], lastImport: null, vatQuestion: null });
  });

  it("RF-LP-10: only a spreadsheet is accepted", async () => {
    const app = await listsApp();
    const response = await app.upload(new Uint8Array([0x89, 0x50, 0x00, 0x47]));
    expect(response.status).toBe(415);
  });

  it.each([
    ["a file not uploaded", { file: `${"a".repeat(64)}.csv`, fileName: "x.csv", isWithVat: null }, 404],
    ["a file name that is not the server's", { file: "lista.csv", fileName: "x.csv", isWithVat: null }, 400],
    ["an empty name", { file: `${"a".repeat(64)}.csv`, fileName: " ", isWithVat: null }, 400],
  ])("CU-04: importing %s fails", async (_, body, status) => {
    const app = await listsApp();
    expect((await app.request("/api/lists/import", postJson(body))).status).toBe(status);
  });

  it("ADR-0028 §6: the same import sent twice with the same Idempotency-Key is done once", async () => {
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    const app = await listsApp();
    const { file } = (await (await app.upload(csvOf(sheetOf("erpa", first)))).json()) as { file: string };
    const init = { ...postJson({ file, fileName: "x.csv", isWithVat: null }) };
    const key = { "Content-Type": "application/json", "Idempotency-Key": "same" };
    const once = await (await app.request("/api/lists/import", { ...init, headers: key })).json();
    const again = await (await app.request("/api/lists/import", { ...init, headers: key })).json();
    expect(again).toEqual(once);
    expect(await app.db.selectFrom("list_import").select("id").execute()).toHaveLength(1);
  });
});

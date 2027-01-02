// CU-27 RF-VP-03 to RF-VP-06, RF-VP-08, RF-VP-28, RF-VP-29, ADR-0059 §3: a sheet asked for to be seen, against the real
// server.
import { rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as reader from "@backend/app/sheetView";
import { holdOnly } from "@backend/app/permissionFixtures";
import type { SheetViewData } from "@shared/lists/sheetTypes";
import { securityLimits } from "@shared/security/securityLimits";
import type { ShippedRecipe } from "./shippedRecipes";
import { firstRows, listed, listsApp, secondRows, sheetOf, testRecipe, type ListsApp } from "./testLists";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("./shippedRecipes", () => ({ shippedRecipes }));
vi.mock("@backend/app/sheetView", { spy: true });

afterEach(() => {
  shippedRecipes.splice(0);
  vi.clearAllMocks();
});

const imported = async (rows = firstRows): Promise<ListsApp> => {
  shippedRecipes.push(testRecipe("erpa", "ERPA"));
  const app = await listsApp();
  await app.importSheet(sheetOf("erpa", rows), { fileName: "Lista ERPA.csv" });
  return app;
};
const sheetIdOf = async (app: ListsApp): Promise<string> => (await listed(app)).lists[0]?.sheetId as string;
const view = (app: ListsApp, id: string): Promise<Response> => app.request(`/api/lists/sheetView/${id}`);
const seen = async (app: ListsApp, id: string): Promise<SheetViewData> =>
  (await (await view(app, id)).json()) as SheetViewData;
const fileOf = async (app: ListsApp): Promise<string> => {
  const { file_hash, file_kind } = await app.db
    .selectFrom("supplier_sheet")
    .selectAll()
    .executeTakeFirstOrThrow();
  return join(app.filesDir, `${file_hash}.${file_kind}`);
};

// Each reading is a process of its own (RNF-30): slower than the default 5 s under a loaded machine.
describe("a sheet to be seen", { timeout: 20_000 }, () => {
  it("RF-VP-08: the supplier, the file, when, and each row with its product in the catalogue", async () => {
    const app = await imported();
    const { supplier, file, when, tabs } = await seen(app, await sheetIdOf(app));
    expect({ supplier, file, when }).toMatchObject({ supplier: "ERPA", file: "Lista ERPA.csv" });
    expect(when).toMatch(/^Hoy, /);
    const products = await app.db.selectFrom("product").select(["id", "code"]).execute();
    const idOf = (code: string): string => products.find((one) => one.code === code)?.id ?? "";
    expect(tabs[0]?.rows.map(({ products: linked }) => linked?.[0]?.id)).toEqual([
      undefined,
      idOf("L1"),
      idOf("L2"),
      idOf("L3"),
    ]);
  });

  it("RF-VP-04: a pending one, that no parser knows, is seen with no supplier nor products", async () => {
    const app = await listsApp();
    await app.importSheet(sheetOf("otra", firstRows), { fileName: "otra.csv" });
    const data = await seen(app, await sheetIdOf(app));
    expect(data).toMatchObject({
      supplier: null,
      file: "otra.csv",
      tabs: [{ head: null, nameColumn: null }],
    });
    expect(data.tabs[0]?.rows[1]?.cells.slice(0, 3)).toEqual(["L1", "Llave acética 13 mm", "100"]);
  });

  it("RF-VP-03: only the last one of each supplier: the one it replaced is not there any more", async () => {
    const app = await imported();
    const old = await sheetIdOf(app);
    await app.importSheet(sheetOf("erpa", secondRows));
    const answer = await view(app, old);
    expect(answer.status).toBe(404);
    expect(await answer.json()).toMatchObject({ code: "sheet_not_found" });
  });

  it("RF-VP-06: one without its file has nothing to see", async () => {
    const app = await imported();
    const id = await sheetIdOf(app);
    await rm(await fileOf(app));
    expect((await view(app, id)).status).toBe(404);
    await app.db.updateTable("supplier_sheet").set({ file_hash: null }).execute();
    expect((await view(app, id)).status).toBe(404);
    expect(await sheetIdOf(app)).toBeUndefined();
  });

  it("RF-VP-29: one that cannot be read says so", async () => {
    const app = await imported();
    const id = await sheetIdOf(app);
    await app.db.updateTable("supplier_sheet").set({ file_kind: "xlsx" }).execute();
    await writeFile(await fileOf(app), "no es un zip");
    const answer = await view(app, id);
    expect(answer.status).toBe(422);
    expect(await answer.json()).toMatchObject({ code: "sheet_unreadable" });
  });

  it("RF-VP-05: with «Ver las planillas» yes, but not where its file is; without it, no", async () => {
    const app = await imported();
    const id = await sheetIdOf(app);
    expect((await seen(app, id)).fileUrl).toMatch(/^\/api\/files\/[0-9a-f]{64}\.csv$/);
    await holdOnly(app, ["lists.view"]);
    const data = await seen(app, id);
    expect(data.supplier).toBe("ERPA");
    expect(data).not.toHaveProperty("fileUrl");
    await holdOnly(app, ["products.view"]);
    expect((await view(app, id)).status).toBe(403);
  });

  it("RF-VP-27 RF-VP-28: the browser does not keep it, and seeing it leaves nothing in Actividad", async () => {
    const app = await imported();
    const entries = () => app.db.selectFrom("audit_entry").select("id").execute();
    const before = await entries();
    const answer = await view(app, await sheetIdOf(app));
    expect(answer.headers.get("Cache-Control")).toContain("no-store");
    expect(await entries()).toEqual(before);
  });

  it("RNF-30: an account with too many waiting is asked to wait, and then goes on", async () => {
    const app = await imported();
    const id = await sheetIdOf(app);
    const many = Array.from({ length: securityLimits.sheetsPerAccount + 1 }, () => view(app, id));
    const statuses = (await Promise.all(many)).map(({ status }) => status);
    expect(statuses.filter((status) => status === 200)).toHaveLength(securityLimits.sheetsPerAccount);
    expect(statuses.filter((status) => status === 429)).toHaveLength(1);
    expect((await view(app, id)).status).toBe(200);
  });

  it("ADR-0059 §3: two requests at once share the reading; so does a later one, for a while", async () => {
    const app = await imported();
    const id = await sheetIdOf(app);
    await Promise.all([seen(app, id), seen(app, id)]);
    expect(reader.sheetView).toHaveBeenCalledTimes(1);
    await seen(app, id);
    expect(reader.sheetView).toHaveBeenCalledTimes(1);
  });
});

// RF-VE-10 RF-AU-05: hostile cases of taking a code off.
import { expect, it } from "vitest";
import type { TestApp } from "@backend/app/testApp";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import { shownEntries } from "@backend/app/shownEntryFixtures";
import type { CatalogChanges } from "@shared/catalog/types";
import { ids } from "./catalogFixtures";

const listCode = "7798456777991";
const codes = async (app: TestApp, id: string): Promise<string[] | undefined> =>
  ((await (await app.request("/api/catalog/changes?since=0")).json()) as CatalogChanges).rows.find(
    (r) => r.id === id,
  )?.barcodes;
const remove = (app: TestApp, code: string, isRemoved: boolean): Promise<Response> =>
  Promise.resolve(
    app.request("/api/catalog/removeBarcode", postJson({ productId: ids.wrench, code, isRemoved })),
  );
const associate = (app: TestApp, barcode: string | null): Promise<Response> =>
  Promise.resolve(app.request("/api/catalog/barcode", postJson({ productId: ids.wrench, barcode })));

it("undo of a removal after another code was associated puts the code back, or says it could not", async () => {
  const app = await seededApp();
  await associate(app, "111");
  await remove(app, "111", true);
  await associate(app, "222");
  const undone = await remove(app, "111", false);
  expect(undone.status !== 200 || (await codes(app, ids.wrench))?.includes("111")).toBe(true);
});
it("RF-VE-10: associating a code that had been taken off says so, and it can be taken off again («Deshacer»)", async () => {
  const app = await seededApp();
  await remove(app, listCode, true);
  expect(await (await associate(app, listCode)).json()).toMatchObject({ wasRemoved: true });
  expect(await (await associate(app, listCode)).json()).toMatchObject({ wasRemoved: false });
  await remove(app, listCode, true);
  await associate(app, null);
  expect(await codes(app, ids.wrench)).toEqual([]);
});
it("RF-AU-05: taking off a code the product does not have, or twice, says nothing in Actividad", async () => {
  const app = await seededApp();
  await remove(app, "999", true);
  await remove(app, listCode, true);
  await remove(app, listCode, true);
  expect(await shownEntries(app.db)).toHaveLength(1);
});
it("RF-VE-10: a code the product never had cannot be put back: it says so, and nothing is written", async () => {
  const app = await seededApp();
  const version = async (): Promise<unknown> =>
    ((await (await app.request("/api/catalog/changes?since=0")).json()) as CatalogChanges).version;
  const before = await version();
  const undone = await remove(app, "999", false);
  expect([undone.status, await undone.json()]).toMatchObject([409, { code: "barcode_gone" }]);
  // One that is there already is as it should be: the answer that got lost asked twice.
  expect(await (await remove(app, listCode, false)).json()).toEqual({ version: before });
  expect([await version(), await shownEntries(app.db)]).toEqual([before, []]);
});
it("RF-VE-10: only with session, from the site, with a sound body and the permission", async () => {
  const app = await seededApp();
  const body = { productId: ids.wrench, code: listCode, isRemoved: true };
  const status = async (b: object, headers = {}): Promise<number> =>
    (await app.request("/api/catalog/removeBarcode", postJson(b, headers))).status;
  expect(await status(body, { Cookie: "" })).toBe(401);
  expect(await status(body, { Origin: "https://evil.example" })).toBe(403);
  for (const bad of [{ code: "1".repeat(5000) }, { code: " " }, { code: null }, { isRemoved: 1 }])
    expect(await status({ ...body, ...bad })).toBe(400);
  await app.db.deleteFrom("user_role").execute();
  expect(await status(body)).toBe(403);
});

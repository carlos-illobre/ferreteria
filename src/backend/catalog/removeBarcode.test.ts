// RF-VE-10: a product's codes taken off one by one, and put back («Deshacer»).
import { describe, expect, it } from "vitest";
import type { TestApp } from "@backend/app/testApp";
import type { CatalogChanges, CatalogRow } from "@shared/catalog/types";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import { ids } from "./catalogFixtures";

const rowOf = async ({ request }: TestApp, id: string): Promise<CatalogRow | undefined> =>
  ((await (await request("/api/catalog/changes?since=0")).json()) as CatalogChanges).rows.find(
    (row) => row.id === id,
  );

const send = async (app: TestApp, body: object): Promise<Response> =>
  app.request("/api/catalog/removeBarcode", postJson(body));
const take = (app: TestApp, productId: string, code: string): Promise<Response> =>
  send(app, { productId, code, isRemoved: true });
const putBack = (app: TestApp, productId: string, code: string): Promise<Response> =>
  send(app, { productId, code, isRemoved: false });

describe("taking a barcode off (RF-VE-10)", () => {
  it("RF-VE-10: each code is taken off on its own, the list's too, and «Deshacer» puts it back as it was", async () => {
    const app = await seededApp();
    await app.request("/api/catalog/barcode", postJson({ productId: ids.wrench, barcode: "111" }));
    expect(await (await take(app, ids.wrench, "7798456777991")).json()).toEqual({ version: 3 });
    expect((await rowOf(app, ids.wrench))?.barcodes).toEqual(["111"]);
    await take(app, ids.wrench, "111");
    expect(await rowOf(app, ids.wrench)).toMatchObject({ barcode: null, barcodes: [] });
    await putBack(app, ids.wrench, "7798456777991");
    await putBack(app, ids.wrench, "111");
    expect((await rowOf(app, ids.wrench))?.barcodes).toEqual(["111", "7798456777991"]);
  });

  it("RF-VE-10: a code taken off goes to another product, and back to its own when it is read for it again", async () => {
    const app = await seededApp();
    await take(app, ids.wrench, "7798456777991");
    await app.request("/api/catalog/barcode", postJson({ productId: ids.tape, barcode: "7798456777991" }));
    expect((await rowOf(app, ids.tape))?.barcodes).toEqual(["7798456777991"]);
    await app.request("/api/catalog/barcode", postJson({ productId: ids.wrench, barcode: "7798456777991" }));
    expect((await rowOf(app, ids.wrench))?.barcodes).toEqual(["7798456777991"]);
  });

  it("CU-06: a code taken off a product that does not exist answers 404", async () => {
    expect((await take(await seededApp(), "nope", "111")).status).toBe(404);
  });
});

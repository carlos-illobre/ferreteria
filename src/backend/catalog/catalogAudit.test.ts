// What Productos leaves in the audit (RF-AU-05, RF-AU-10; ADR-0050 §1 and §3): the barcode with its before and after
// and the product it belongs to, and the photo saved; sending its file and the phone's scan write nothing, so they
// leave no entry.
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import { ids, webp } from "./catalogFixtures";
import { shownEntries } from "@backend/app/shownEntryFixtures";

const nameOf = async ({ db }: TestApp, id: string): Promise<string> =>
  (await db.selectFrom("product").select("name").where("id", "=", id).executeTakeFirstOrThrow()).name;

const upload = async ({ request }: TestApp, seed: number): Promise<string> => {
  const init = { method: "POST", body: webp(seed), headers: { "Content-Type": "image/webp" } };
  return ((await (await request("/api/catalog/photo", init)).json()) as { file: string }).file;
};

describe("Productos in the audit", () => {
  it("RF-AU-05: a barcode, with what it was and what it is, names its product", async () => {
    const app = await seededApp();
    await app.request("/api/catalog/barcode", postJson({ productId: ids.tape, barcode: "111" }));
    await app.request("/api/catalog/barcode", postJson({ productId: ids.tape, barcode: null }));
    const name = await nameOf(app, ids.tape);
    const product = { kind: "product", id: ids.tape, name };
    expect(await shownEntries(app.db)).toMatchObject([
      {
        type: "catalog.barcodeSaved",
        text: `Cambió el código de barras de ${name}`,
        group: "Productos",
        changes: [{ table: "product_barcode", key: { code: "111" }, kind: "insert" }],
        targets: [product],
      },
      {
        changes: [{ table: "product_barcode", kind: "delete", fields: { code: ["111", null] } }],
        targets: [product],
      },
    ]);
  });

  it("RF-AU-05: a barcode taken off and a photo deleted say so, with their product", async () => {
    const app = await seededApp();
    const code = "7798456777991";
    await app.request(
      "/api/catalog/removeBarcode",
      postJson({ productId: ids.wrench, code, isRemoved: true }),
    );
    await app.request(
      "/api/catalog/removeBarcode",
      postJson({ productId: ids.wrench, code, isRemoved: false }),
    );
    const files = { photo: await upload(app, 1), thumb: await upload(app, 2) };
    await app.request("/api/catalog/savePhoto", postJson({ productId: ids.wrench, files }));
    await app.request("/api/catalog/savePhoto", postJson({ productId: ids.wrench, files: null }));
    const name = await nameOf(app, ids.wrench);
    const targets = [{ kind: "product", id: ids.wrench, name }];
    expect(await shownEntries(app.db)).toMatchObject([
      {
        text: `Quitó un código de barras de ${name}`,
        targets,
        changes: [{ table: "product_barcode", kind: "update", fields: { is_removed: [0, 1] } }],
      },
      { text: `Cambió el código de barras de ${name}`, targets },
      { text: `Cambió la foto de ${name}`, targets },
      { text: `Borró la foto de ${name}`, targets },
    ]);
  });

  it("RF-AU-10: a barcode of a product that does not exist is not done", async () => {
    const app = await seededApp();
    const unknown = "00000000-0000-7000-8000-000000000999";
    await app.request("/api/catalog/barcode", postJson({ productId: unknown, barcode: "111" }));
    expect(await shownEntries(app.db)).toMatchObject([
      {
        text: "Cambió el código de barras de un producto",
        outcome: "rejected",
        outcomeCode: "product_not_found",
      },
    ]);
  });

  it("RF-AU-05, RF-AU-03: a photo saved: the product's photo before and after; sending its files is no entry", async () => {
    const app = await seededApp();
    const files = { photo: await upload(app, 1), thumb: await upload(app, 2) };
    await app.request("/api/catalog/savePhoto", postJson({ productId: ids.tape, files }));
    const name = await nameOf(app, ids.tape);
    const entries = await shownEntries(app.db);
    expect(entries.map(({ text }) => text)).toEqual([`Cambió la foto de ${name}`]);
    expect(entries[0]).toMatchObject({
      changes: [
        {
          table: "product",
          key: { id: ids.tape },
          kind: "update",
          fields: {
            photo_hash: [null, files.photo.split(".")[0]],
            thumb_hash: [null, files.thumb.split(".")[0]],
          },
        },
      ],
      targets: [{ kind: "product", id: ids.tape, name }],
    });
  });

  it("RF-AU-03: the phone's scan and the computer asking for it write nothing: no entry", async () => {
    const app = await seededApp();
    await app.request("/api/catalog/phoneScan", postJson({ isOpen: true }));
    await app.request("/api/catalog/scan", postJson({ code: "7798456777991" }));
    expect(await shownEntries(app.db)).toEqual([]);
  });
});

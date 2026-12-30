// What Productos saves of a product and sends to the computer (RF-VE-10, RF-IN-11, RF-US-06; ADR-0026 §3,
// ADR-0029 §3, ADR-0030 §2): a barcode for good, a photo that replaces the one before, the phone's scan.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { TestApp } from "@backend/app/testApp";
import type { CatalogChanges, CatalogRow } from "@shared/catalog/types";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import { ids, webp } from "./catalogFixtures";

const rowOf = async ({ request }: TestApp, id: string): Promise<CatalogRow | undefined> =>
  ((await (await request("/api/catalog/changes?since=0")).json()) as CatalogChanges).rows.find(
    (row) => row.id === id,
  );
const upload = async ({ request }: TestApp, file: Uint8Array): Promise<string> => {
  const response = await request("/api/catalog/photo", {
    method: "POST",
    body: file,
    headers: { "Content-Type": "image/webp" },
  });
  return ((await response.json()) as { file: string }).file;
};
const photoOf = async (app: TestApp, seed: number): Promise<{ photo: string; thumb: string }> => ({
  photo: await upload(app, webp(seed)),
  thumb: await upload(app, webp(seed + 100)),
});

describe("associating a barcode (RF-VE-10)", () => {
  it("RF-VE-10: the code stays with the product, ahead of the list's, and the catalog version goes up", async () => {
    const app = await seededApp();
    const response = await app.request(
      "/api/catalog/barcode",
      postJson({ productId: ids.wrench, barcode: " 7790000000017 " }),
    );
    expect(await response.json()).toEqual({ version: 2 });
    expect(await rowOf(app, ids.wrench)).toMatchObject({
      barcode: "7790000000017",
      barcodes: ["7790000000017", "7798456777991"],
    });
  });

  it("RF-VE-10: a new code replaces the associated one; null takes it away and the list's stays", async () => {
    const app = await seededApp();
    await app.request("/api/catalog/barcode", postJson({ productId: ids.tape, barcode: "111" }));
    await app.request("/api/catalog/barcode", postJson({ productId: ids.tape, barcode: "222" }));
    expect((await rowOf(app, ids.tape))?.barcodes).toEqual(["222"]);
    await app.request("/api/catalog/barcode", postJson({ productId: ids.wrench, barcode: null }));
    await app.request("/api/catalog/barcode", postJson({ productId: ids.tape, barcode: null }));
    expect([(await rowOf(app, ids.tape))?.barcode, (await rowOf(app, ids.wrench))?.barcodes]).toEqual([
      null,
      ["7798456777991"],
    ]);
  });

  it("RF-VE-10: the list's own code again leaves it once («Deshacer»)", async () => {
    const app = await seededApp();
    await app.request("/api/catalog/barcode", postJson({ productId: ids.wrench, barcode: "111" }));
    await app.request("/api/catalog/barcode", postJson({ productId: ids.wrench, barcode: "7798456777991" }));
    expect((await rowOf(app, ids.wrench))?.barcodes).toEqual(["7798456777991"]);
  });

  const take = (app: TestApp, productId: string, code: string, isRemoved: boolean): Promise<Response> =>
    Promise.resolve(app.request("/api/catalog/removeBarcode", postJson({ productId, code, isRemoved })));

  it("RF-VE-10: each code is taken off on its own, the list's too, and «Deshacer» puts it back as it was", async () => {
    const app = await seededApp();
    await app.request("/api/catalog/barcode", postJson({ productId: ids.wrench, barcode: "111" }));
    expect(await (await take(app, ids.wrench, "7798456777991", true)).json()).toEqual({ version: 3 });
    expect((await rowOf(app, ids.wrench))?.barcodes).toEqual(["111"]);
    await take(app, ids.wrench, "111", true);
    expect(await rowOf(app, ids.wrench)).toMatchObject({ barcode: null, barcodes: [] });
    await take(app, ids.wrench, "7798456777991", false);
    await take(app, ids.wrench, "111", false);
    expect((await rowOf(app, ids.wrench))?.barcodes).toEqual(["111", "7798456777991"]);
  });

  it("RF-VE-10: a code taken off goes to another product, and back to its own when it is read for it again", async () => {
    const app = await seededApp();
    await take(app, ids.wrench, "7798456777991", true);
    await app.request("/api/catalog/barcode", postJson({ productId: ids.tape, barcode: "7798456777991" }));
    expect((await rowOf(app, ids.tape))?.barcodes).toEqual(["7798456777991"]);
    await app.request("/api/catalog/barcode", postJson({ productId: ids.wrench, barcode: "7798456777991" }));
    expect((await rowOf(app, ids.wrench))?.barcodes).toEqual(["7798456777991"]);
  });

  it("CU-06: a code taken off a product that does not exist answers 404", async () => {
    expect((await take(await seededApp(), "nope", "111", true)).status).toBe(404);
  });

  it("CU-06: a product that does not exist answers 404; a body without code, 400", async () => {
    const app = await seededApp();
    const missing = await app.request(
      "/api/catalog/barcode",
      postJson({ productId: "nope", barcode: "111" }),
    );
    const invalid = await app.request(
      "/api/catalog/barcode",
      postJson({ productId: ids.wrench, barcode: " " }),
    );
    expect([missing.status, invalid.status]).toEqual([404, 400]);
  });

  it("ADR-0028 §6: the same Idempotency-Key saves once and answers the same", async () => {
    const app = await seededApp();
    const init = postJson({ productId: ids.wrench, barcode: "111" });
    const twice = { ...init, headers: { ...init.headers, "Idempotency-Key": "same-key" } };
    const answers = [
      await app.request("/api/catalog/barcode", twice),
      await app.request("/api/catalog/barcode", twice),
    ];
    expect(await Promise.all(answers.map((answer) => answer.json()))).toEqual([
      { version: 2 },
      { version: 2 },
    ]);
  });
});

describe("a product's photo (RF-IN-11, ADR-0026)", () => {
  it("RF-IN-11: the photo and its thumbnail go up as WebP and the product shows them", async () => {
    const app = await seededApp();
    const files = await photoOf(app, 1);
    const response = await app.request("/api/catalog/savePhoto", postJson({ productId: ids.tape, files }));
    expect(await response.json()).toEqual({ version: 2 });
    expect(await rowOf(app, ids.tape)).toMatchObject({
      photoUrl: `/api/files/${files.photo}`,
      thumbUrl: `/api/files/${files.thumb}`,
    });
    expect((await app.request(`/api/files/${files.photo}`)).headers.get("Content-Type")).toBe("image/webp");
  });

  it("ADR-0026 §3: a new photo replaces the one before and deletes its files; null leaves none", async () => {
    const app = await seededApp();
    const first = await photoOf(app, 1);
    const second = await photoOf(app, 2);
    await app.request("/api/catalog/savePhoto", postJson({ productId: ids.tape, files: first }));
    await app.request("/api/catalog/savePhoto", postJson({ productId: ids.tape, files: second }));
    const kept = (name: string): boolean => existsSync(join(app.filesDir, name));
    expect([first.photo, first.thumb, second.photo, second.thumb].map(kept)).toEqual([
      false,
      false,
      true,
      true,
    ]);
    await app.request("/api/catalog/savePhoto", postJson({ productId: ids.tape, files: null }));
    expect(await rowOf(app, ids.tape)).toMatchObject({ photoUrl: null, thumbUrl: null });
    expect(kept(second.photo)).toBe(false);
  });

  it("ADR-0026 §3: a file another product still shows is kept", async () => {
    const app = await seededApp();
    const files = await photoOf(app, 1);
    await app.request("/api/catalog/savePhoto", postJson({ productId: ids.tape, files }));
    await app.request("/api/catalog/savePhoto", postJson({ productId: ids.wrench, files }));
    await app.request("/api/catalog/savePhoto", postJson({ productId: ids.tape, files: null }));
    expect(existsSync(join(app.filesDir, files.photo))).toBe(true);
  });

  it("ADR-0026 §1: only WebP goes up (415); a photo not uploaded first, 400; an unknown product, 404", async () => {
    const app = await seededApp();
    const png = await app.request("/api/catalog/photo", {
      method: "POST",
      body: new Uint8Array([0x89, 0x50, 0x4e, 0x47]),
      headers: { "Content-Type": "image/webp" },
    });
    const notUploaded = { photo: `${"a".repeat(64)}.webp`, thumb: `${"b".repeat(64)}.webp` };
    const unknown = await app.request(
      "/api/catalog/savePhoto",
      postJson({ productId: ids.tape, files: notUploaded }),
    );
    const missing = await app.request(
      "/api/catalog/savePhoto",
      postJson({ productId: "nope", files: await photoOf(app, 1) }),
    );
    expect([png.status, unknown.status, missing.status]).toEqual([415, 400, 404]);
  });
});

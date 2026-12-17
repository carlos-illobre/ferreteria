// ADR-0026 §3: an image no row shows any more is deleted; one a product or a customer still shows stays, whichever
// row stopped showing it (RF-IN-11, RF-CC-01).
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { commonIds } from "@backend/db/seed/commonIds";
import { deleteUnusedImages } from "./deleteUnusedImages";
import { seededApp } from "./seededApp";

const hash = "b".repeat(64);

const withImage = async () => {
  const app = await seededApp();
  writeFileSync(join(app.filesDir, `${hash}.webp`), "image");
  const isKept = async (): Promise<boolean> => {
    await deleteUnusedImages(app.db, app.filesDir, [null, hash]);
    return existsSync(join(app.filesDir, `${hash}.webp`));
  };
  return { app, isKept };
};

describe("deleteUnusedImages", () => {
  it("ADR-0026 §3: a product's photo that a customer shows as its logo stays", async () => {
    const { app, isKept } = await withImage();
    await app.db
      .insertInto("customer")
      .values({
        ...{ id: "customer-1", name: "Cliente", description: "", logo_hash: hash, invoice_type: "B" },
        ...{ cuit: null, can_use_account: 0, blocked_at: null, created_at: "2026-12-16T12:00:00.000Z" },
      })
      .execute();
    expect(await isKept()).toBe(true);
  });

  it("ADR-0026 §3: a customer's logo that a product shows as its thumbnail stays; shown by none, it goes", async () => {
    const { app, isKept } = await withImage();
    const product = app.db.updateTable("product").where("id", "=", commonIds.products.tape);
    await product.set({ thumb_hash: hash }).execute();
    expect(await isKept()).toBe(true);
    await product.set({ thumb_hash: null }).execute();
    expect(await isKept()).toBe(false);
  });
});

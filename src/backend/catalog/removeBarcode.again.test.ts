// RF-VE-10: a code of the list taken off and scanned back is the product's as before.
import { expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import { ids } from "./catalogFixtures";

it("RF-VE-10: a code of the list, taken off and scanned back, stays when another one is associated later", async () => {
  const app = await seededApp();
  const productId = ids.wrench;
  const code = "7798456777991";
  const associate = (barcode: string | null) =>
    app.request("/api/catalog/barcode", postJson({ productId, barcode }));
  await app.request("/api/catalog/removeBarcode", postJson({ productId, code, isRemoved: true }));
  await associate(code);
  await associate("222");
  const rows = await app.db
    .selectFrom("product_barcode")
    .select("code")
    .where("product_id", "=", productId)
    .where("is_removed", "=", 0)
    .orderBy("code")
    .execute();
  expect(rows.map((row) => row.code)).toEqual(["222", code]);
});

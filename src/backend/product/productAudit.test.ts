// What a product's own screen leaves in the audit (RF-AU-05, RF-AU-10; ADR-0050 §1 and §3): its place and minimum,
// units written off and the % chosen, each with the product's fields before and after.
import { describe, expect, it } from "vitest";
import { shownEntries } from "@backend/app/shownEntryFixtures";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import { ids } from "./productFixtures";

describe("a product's screen in the audit", () => {
  it("RF-AU-05: place, write-off and %: one entry each, with the fields that changed", async () => {
    const app = await seededApp();
    const before = await app.db
      .selectFrom("product")
      .select(["name", "stock_milli", "last_markup_e2"])
      .where("id", "=", ids.wrench)
      .executeTakeFirstOrThrow();
    await app.request(
      "/api/product/place",
      postJson({ productId: ids.wrench, location: "Pasillo 2", minStock: 4 }),
    );
    await app.request(
      "/api/product/writeOff",
      postJson({ productId: ids.wrench, quantity: 1, reason: "Rota" }),
    );
    await app.request("/api/product/markup", postJson({ productId: ids.wrench, markup: 47 }));
    const product = { kind: "product", id: ids.wrench, name: before.name };
    const change = (fields: object): object => ({
      table: "product",
      key: { id: ids.wrench },
      kind: "update",
      fields,
    });
    expect(await shownEntries(app.db)).toMatchObject([
      {
        type: "product.placeSaved",
        text: `Cambió la ubicación o el mínimo de ${before.name}`,
        changes: [change({ location: [null, "Pasillo 2"], min_stock_milli: [null, 4000] })],
        targets: [product],
      },
      {
        type: "product.writtenOff",
        text: `Dio de baja unidades de ${before.name}`,
        changes: [change({ stock_milli: [before.stock_milli, before.stock_milli - 1000] })],
        targets: [product],
      },
      {
        type: "product.markupSaved",
        text: `Eligió el % de ganancia de ${before.name}`,
        changes: [change({ last_markup_e2: [before.last_markup_e2, 4700] })],
        targets: [product],
      },
    ]);
  });

  it("RF-AU-10: a write-off of a product that does not exist is not done", async () => {
    const app = await seededApp();
    const unknown = "00000000-0000-7000-8000-000000000999";
    await app.request("/api/product/writeOff", postJson({ productId: unknown, quantity: 1, reason: "Rota" }));
    expect(await shownEntries(app.db)).toMatchObject([
      { text: "Dio de baja unidades de un producto", outcome: "rejected", outcomeCode: "product_not_found" },
    ]);
  });
});

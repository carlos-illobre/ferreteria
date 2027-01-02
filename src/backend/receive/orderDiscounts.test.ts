// RF-CO-09, RF-CO-05: the invoice's prices against an order with discounts one over another: to the cent, and also when
// the invoice brings the prices before them.
import { describe, expect, it } from "vitest";
import { confirmed, receiveApp, receiveIds, type ReceiveApp } from "./receiveFixtures";

// The order of the invented note, with 10+5+3 and the tape at that list price.
const chained = async (priceE4 = 12_000_000, change: object = { location: null }): Promise<ReceiveApp> => {
  const app = await receiveApp();
  await app.db
    .updateTable("purchase_order")
    .set({ discount_e2: 1707, discount_chain: "[1000,500,300]" })
    .execute();
  await app.db
    .updateTable("purchase_order_line")
    .set({ list_price_e4: priceE4 })
    .where("product_id", "=", receiveIds.tape)
    .execute();
  await app.db.updateTable("product").set(change).where("id", "=", receiveIds.tape).execute();
  return app;
};

const tapeOf = async (app: ReceiveApp) => {
  const { document } = await app.readNote();
  return document.lines.find(({ productId }) => productId === receiveIds.tape);
};

const pricesOff = async (app: ReceiveApp, price: number): Promise<unknown[]> => {
  const body = confirmed((await app.readNote()).document);
  const lines = body.lines.map((line) => (line.productId === receiveIds.tape ? { ...line, price } : line));
  await app.save({ ...body, lines });
  const found = await app.db
    .selectFrom("anomaly")
    .select("data")
    .where("type", "=", "invoicePrice")
    .execute();
  return found
    .map(({ data }) => JSON.parse(data ?? "") as { productId: string; orderPrice: number })
    .filter(({ productId }) => productId === receiveIds.tape)
    .map(({ orderPrice }) => orderPrice);
};

describe("the invoice's prices against an order with several discounts", () => {
  it("RF-CO-09: an expensive product has no false difference: the discounts, not their rounded sum", async () => {
    // 5.000.000 less 10, 5 and 3 %: 4.146.750; with 17,07 % it would be 4.146.500.
    const app = await chained(50_000_000_000);
    expect(await tapeOf(app)).toMatchObject({ orderPrice: 4_146_750, orderPriceBefore: 5_000_000 });
    expect(await pricesOff(app, 4_146_750)).toEqual([]);
  });

  it("RF-LP-06: without VAT, as the invoice, when the list includes it", async () => {
    const app = await chained(12_100_000, { is_list_with_vat: 1 });
    expect(await tapeOf(app)).toMatchObject({ orderPrice: 829.35, orderPriceBefore: 1000 });
  });

  it("RF-CO-09, ADR-0065: with the VAT the order was sent with, whatever its product pays now", async () => {
    const app = await chained(12_100_000, { is_list_with_vat: 0, vat_rate_e2: 1050 });
    await app.db.updateTable("purchase_order_line").set({ is_list_with_vat: 1, vat_rate_e2: 2100 }).execute();
    expect(await tapeOf(app)).toMatchObject({ orderPrice: 829.35, orderPriceBefore: 1000 });
  });

  it.each([
    ["the price before the discounts, which the invoice takes at the foot, is no difference", 1200, []],
    ["another one is", 1100, [995.22]],
  ])("RF-CO-09: %s", async (_, price, off) => {
    expect(await pricesOff(await chained(), price)).toEqual(off);
  });

  it("RF-CO-08 RF-CO-09: the same for an ordered product that is still provisional", async () => {
    const app = await chained(12_000_000, { status: "provisional" });
    expect(await pricesOff(app, 1200)).toEqual([]);
  });
});

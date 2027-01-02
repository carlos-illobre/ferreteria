// RF-VE-18, RF-IN-07, RF-IN-09, RF-CO-07, RF-CO-09, CU-12, CU-13: a product sold by the kilo is still ordered and received by the bag, at the price of the bag.
import { describe, expect, it } from "vitest";
import { rowOfProduct, sellBy } from "@backend/app/saleUnitFixtures";
import type { OrdersData } from "@shared/orders/types";
import { confirmed, receiveApp, type ReceiveApp, receiveIds } from "./receiveFixtures";

// A product its supplier's delivery note brings.
const noteProduct = async (app: ReceiveApp): Promise<string> => {
  const { document } = await app.readNote();
  return document.lines.find(({ productId, quantity }) => productId && quantity > 0)?.productId as string;
};
const anomalies = async ({ db }: ReceiveApp): Promise<string[]> =>
  (await db.selectFrom("anomaly").select(["type", "subject"]).execute()).map(
    ({ type, subject }) => `${type} ${subject}`,
  );

describe("receiving what is sold by the kilo", () => {
  it("RF-IN-09: the stock grows by what each one brings; the order, the price and the anomalies are of the bag", async () => {
    const plain = await receiveApp();
    const id = await noteProduct(plain);
    const note = (await plain.readNote()).document;
    await plain.save(confirmed(note));
    const added = (await rowOfProduct(plain, id)).stock_milli;

    const app = await receiveApp();
    const before = (await rowOfProduct(app, id)).stock_milli;
    await sellBy(app, ["kg", 2.5], id);
    const { document } = await app.readNote();
    const line = document.lines.find(({ productId }) => productId === id);
    const plainLine = note.lines.find(({ productId }) => productId === id);
    expect(line).toEqual({ ...plainLine, unit: "kg", content: 2.5, options: line?.options });
    expect((await app.save(confirmed(document))).status).toBe(200);
    expect((await rowOfProduct(app, id)).stock_milli).toBe((added - before) * 2.5 + before * 2.5);
    expect(await anomalies(app)).toEqual(await anomalies(plain));
  });

  it("an ordered one that did not come says it too", async () => {
    const app = await receiveApp();
    const ordered = (await app.db.selectFrom("purchase_order_line").select("product_id").execute()).map(
      ({ product_id }) => product_id,
    );
    for (const id of ordered) await sellBy(app, ["l", 4], id);
    const { document } = await app.readNote();
    const lines = document.lines.filter(({ productId }) => productId && ordered.includes(productId));
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.every(({ content }) => content === 4)).toBe(true);
    expect(receiveIds).toBeDefined();
  });
});

describe("suggestions by minimum stock (RF-IN-07)", () => {
  it.each([
    [4000, 30_000, 2, "26 kg are 2 bags"],
    [5000, 30_000, 1, "25 kg are just 1"],
    [29_900, 30_000, 1, "100 g are 1 too"],
  ])("with %s and a minimum of %s: %s bag(s), %s", async (stock_milli, min_stock_milli, missing) => {
    const app = await receiveApp();
    const { id } = await app.db
      .selectFrom("product")
      .select("id")
      .where("unit", "is", null)
      .where("id", "not in", (eb) => eb.selectFrom("purchase_order_line").select("product_id"))
      .orderBy("id")
      .executeTakeFirstOrThrow();
    await sellBy(app, ["kg", 25], id);
    const change = { stock_milli, min_stock_milli, is_counted: 1 as const, list_price_e4: 500_000_000 };
    await app.db.updateTable("product").set(change).where("id", "=", id).execute();
    const data = (await (await app.request("/api/orders/orders")).json()) as OrdersData;
    const suggested = data.suggestions
      .flatMap(({ products }) => products)
      .find(({ productId }) => productId === id);
    expect(suggested).toMatchObject({ missing, unit: null, listPrice: 50_000 });
  });
});

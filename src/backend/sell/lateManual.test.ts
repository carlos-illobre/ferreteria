// RF-PR-10: a price by hand is compared with the suggested one of when it was sold.
import { expect, it } from "vitest";
import { debtShop } from "./debtShopFixtures";
import { anomalies } from "./offlineSaleFixtures";
import { ids, line } from "./sellFixtures";

it("RF-PR-10: sold offline near the suggested price, a list that doubles it after does not say the price was far", async () => {
  const shop = await debtShop();
  await shop.importList({ productId: ids.wrench, price: 9420.1 * 2, at: "2026-12-16T15:30:00.000Z" });
  shop.app.setNow("2026-12-16T18:00:00.000Z");
  await shop.buyOffline(line(ids.wrench, { manualPrice: 17_000 }), "2026-12-16T15:00:00.000Z");
  expect((await anomalies(shop.app)).map(({ type }) => type)).toEqual([]);
});

// CU-25, RF-VE-18, RF-SC-15, RF-SC-16: a sale made without internet before its product was sold by another unit.
import { describe, expect, it } from "vitest";
import { rowOfProduct, sellBy, withBag } from "@backend/app/saleUnitFixtures";
import { bagLine } from "./bagLineFixtures";
import { anomalies, sendSale, setUp } from "./offlineSaleFixtures";
import { ids, line } from "./sellFixtures";

describe("a sale that arrives later (CU-25)", () => {
  it("RF-SC-15: a bag sold in a cut, before it was sold by the kilo, is that bag", async () => {
    const { app, device } = await setUp();
    await withBag(app);
    await sellBy(app, ["kg", 25]);
    const sent = { lines: [bagLine({ unit: null })], total: 121_000 };
    expect(await sendSale(device, sent)).toMatchObject({ result: "recorded" });
    expect((await rowOfProduct(app)).stock_milli).toBe(75_000);
    expect(await anomalies(app)).toEqual([]);
  });

  it("RF-SC-16: in a unit it never had, somebody decides", async () => {
    const { app, device } = await setUp();
    await withBag(app);
    const wrong = { ...line(ids.wrench), unit: "l" as const };
    expect(await sendSale(device, { lines: [wrong] })).toMatchObject({ result: "review" });
    const [waiting] = await anomalies(app);
    expect(JSON.stringify(waiting?.data)).toContain("unit_changed");
  });
});

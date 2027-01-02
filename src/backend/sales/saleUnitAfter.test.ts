// RF-VE-18, RF-VE-08, RF-CC-04, RF-VE-05, RF-IN-10, CU-10, CU-14: what was sold in one unit, once the product is sold by another: it is said, returned, owed and
// counted right.
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import { bag, later, rowOfProduct, sellBy, withBag } from "@backend/app/saleUnitFixtures";
import type { CountScreenData } from "@shared/count/types";
import type { CustomerData, CustomersData } from "@shared/customers/types";
import { addCustomers, addSale, customerIds, type SalesApp, testSales } from "./salesFixtures";

const shop = async (): Promise<SalesApp> => {
  const app = await withBag(await testSales());
  await addCustomers(app);
  return app;
};
// A bag at $ 60.500, as it was: 50.000 + 21 %, with 0 % of markup… the sale keeps 50 %.
const bagSale = { id: "s1", total: 181_500, lines: [[bag, 2, 90_750]] as [string, number, number][] };
const answerOf = async <T>(app: SalesApp, path: string): Promise<T> =>
  (await (await app.request(path)).json()) as T;
// By the kilo, as Vender writes it: 10 kg at 3.630.
const sellKilos = async (app: SalesApp, id: string, change: object = {}): Promise<void> => {
  await addSale(app, { id, total: 36_300, lines: [[bag, 10, 3630]], ...change });
  const kilos = { unit: "kg" as const, unit_content_milli: 25_000 };
  await app.db.updateTable("sale_line").set(kilos).where("sale_id", "=", id).execute();
};

describe("a sale of before the change", () => {
  it("RF-VE-12: says what was sold in its own unit, before and after", async () => {
    const app = await shop();
    await addSale(app, bagSale);
    await sellKilos(app, "s2");
    const units = async (): Promise<string[]> =>
      (await app.day("2026-12-16")).sales.map(({ summary }) => summary.split(" · ").at(-1) as string).sort();
    expect(await units()).toEqual(["10 kg", "2 un."]);
    await sellBy(app, ["kg", 25]);
    expect(await units()).toEqual(["10 kg", "2 un."]);
  });

  it("RF-VE-08: one bag returned is 25 kg back, and half of what was charged", async () => {
    const app = await shop();
    await addSale(app, bagSale);
    await sellBy(app, ["kg", 25]);
    later(app);
    const back = { saleId: "s1", reason: "No iba", lines: [{ lineId: "s1-0", quantity: 1 }] };
    expect(await (await app.post("return", back)).json()).toMatchObject({ returned: 90_750 });
    expect((await rowOfProduct(app)).stock_milli).toBe(125_000);
  });

  it("RF-VE-08: voided, what was sold by the kilo comes back to the bags", async () => {
    const app = await shop();
    await sellBy(app, ["kg", 25]);
    await sellKilos(app, "s2");
    await sellBy(app, null);
    later(app);
    expect((await app.post("void", { saleId: "s2", reason: "Error" })).status).toBe(200);
    expect((await rowOfProduct(app)).stock_milli).toBe(4400);
  });

  it("RF-IN-10: 2 bags and 10 kg are 60 kg sold, in 2 sales; by units, 2,4", async () => {
    const app = await shop();
    await addSale(app, bagSale);
    await sellKilos(app, "s2");
    const facts = async () => (await answerOf<CountScreenData>(app, "/api/count/count")).facts[bag];
    expect(await facts()).toMatchObject({ sold: 2.4 });
    await sellBy(app, ["kg", 25]);
    expect(await facts()).toMatchObject({ sold: 60 });
  });

  it("RF-IN-03 RF-IN-04: the value of the stock is the same, and what was counted today is said in the unit of now", async () => {
    const app = await shop();
    later(app);
    await app.request("/api/count/save", postJson({ productId: bag, quantity: 4, unit: null }));
    const screen = () => answerOf<CountScreenData>(app, "/api/count/count");
    const before = await screen();
    await sellBy(app, ["kg", 25]);
    const after = await screen();
    expect(after.progress).toEqual(before.progress);
    expect([before.today[0]?.quantity, after.today[0]?.quantity]).toEqual([4, 100]);
    expect(after.places[bag]?.minStock).toBe(25);
  });
});

describe("a purchase on account (RF-CC-04)", () => {
  it("is owed at today's price of what was taken: 1 bag is 1 bag, 10 kg are 10 kg", async () => {
    const app = await shop();
    const onAccount = { paymentMethod: "account" as const, customerId: customerIds.account };
    await addSale(app, { ...bagSale, ...onAccount, lines: [[bag, 1, 90_750]] });
    await sellKilos(app, "s2", onAccount);
    const debt = async (): Promise<number | undefined> =>
      (await answerOf<CustomersData>(app, "/api/customers/customers")).customers.find(
        ({ id }) => id === customerIds.account,
      )?.debt;
    // 50.000 × 1,5 × 1,21 = 90.750, and 10 × 3.630.
    expect(await debt()).toBe(127_050);
    await sellBy(app, ["kg", 25]);
    expect(await debt()).toBe(127_050);
    await sellBy(app, ["kg", 50]);
    // A bag is still a bag; a kilo is worth half.
    expect(await debt()).toBe(108_900);
    const data = await answerOf<CustomerData>(app, `/api/customers/customer/${customerIds.account}`);
    expect(data.account.lines).toMatchObject([{ quantity: 10, unit: "kg" }, { quantity: 1 }]);
  });

  it("taken at a price by hand, it rises what the cost rose, not what the unit changed", async () => {
    const app = await shop();
    await addSale(app, {
      ...{ ...bagSale, paymentMethod: "account", customerId: customerIds.account },
      lines: [[bag, 1, 80_000]],
    });
    const byHand = { is_manual_price: 1 as const, markup_e2: null, unit_cost_e4: 605_000_000 };
    await app.db.updateTable("sale_line").set(byHand).execute();
    await sellBy(app, ["kg", 25]);
    const { account } = await answerOf<CustomerData>(app, `/api/customers/customer/${customerIds.account}`);
    expect(account.lines).toMatchObject([{ manualPrice: 80_000, costRise: 0 }]);
  });
});

describe("the notebook (RF-VE-05)", () => {
  const paper = (unit?: "kg" | null) => ({
    day: "2026-12-16",
    sales: [
      {
        lines: [{ productId: bag, quantity: 2, price: 4000, ...(unit === undefined ? {} : { unit }) }],
        ...{ paymentMethod: "cash", invoiceType: "B", customerId: null },
      },
    ],
    reading: null,
  });

  it.each([
    ["by the kilo", "kg", { unit: "kg", unit_cost_e4: 24_200_000, stock: 98_000 }],
    ["by bags, from a screen of before", null, { unit: null, unit_cost_e4: 605_000_000, stock: 50_000 }],
    ["by bags, without saying it", undefined, { unit: null, unit_cost_e4: 605_000_000, stock: 50_000 }],
  ] as const)("2 noted %s", async (_what, unit, kept) => {
    const app = await shop();
    await sellBy(app, ["kg", 25]);
    later(app);
    expect((await app.post("paper", paper(unit))).status).toBe(200);
    const line = await app.db
      .selectFrom("sale_line")
      .select(["unit", "unit_cost_e4"])
      .executeTakeFirstOrThrow();
    expect({ ...line, stock: (await rowOfProduct(app)).stock_milli }).toEqual(kept);
  });
});

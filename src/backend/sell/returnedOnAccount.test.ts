// RF-VE-08, RF-CC-04, RF-CC-05: what comes back of a sale on account is not owed any more, at what it owes today; what was
// already paid of the sale stays paid.
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import type { TestApp } from "@backend/app/testApp";
import { seededApp } from "@backend/app/seededApp";
import { addCustomers, customerIds, ids, line, sale } from "./sellFixtures";
import type { ReportsData } from "@shared/reports/types";
import type { CustomerAccount } from "@shared/customers/types";

const customerId = customerIds.account;

const post = async (app: TestApp, path: string, body: unknown): Promise<unknown> => {
  const response = await app.request(path, postJson(body));
  expect(response.status).toBe(200);
  return response.json();
};

// The wrench by hand at $ 12.000 each; returns the sale's id.
const buy = async (app: TestApp, quantity: number): Promise<string> => {
  const lines = [line(ids.wrench, { manualPrice: 12_000, quantity })];
  const sold = await post(app, "/api/sell/charge", sale(lines, { paymentMethod: "account", customerId }));
  return (sold as { saleId: string }).saleId;
};
const bringBack = async (app: TestApp, saleId: string, quantity: number): Promise<void> => {
  const { id } = await app.db
    .selectFrom("sale_line")
    .select("id")
    .where("sale_id", "=", saleId)
    .executeTakeFirstOrThrow();
  await post(app, "/api/sales/return", { saleId, reason: "Vino fallado", lines: [{ lineId: id, quantity }] });
};
const pay = (app: TestApp, amount: number) =>
  post(app, "/api/customers/charge", { customerId, amount, method: "cash" }) as Promise<CustomerAccount>;
const raiseList = (app: TestApp, by: number) =>
  app.db
    .updateTable("product")
    .set({ list_price_e4: Math.round(94_201_000 * by) })
    .where("id", "=", ids.wrench)
    .execute();

const accountOf = async (app: TestApp): Promise<CustomerAccount> =>
  (
    (await (await app.request(`/api/customers/customer/${customerId}`)).json()) as {
      account: CustomerAccount;
    }
  ).account;
// The same in Clientes, in Vender and in Reportes.
const debtOf = async (app: TestApp): Promise<number> => {
  const debts = (await (await app.request("/api/customers/debts")).json()) as Record<string, number>;
  const reports = (await (await app.request("/api/reports/reports?month=2026-12")).json()) as ReportsData;
  const { debt } = (await accountOf(app)).customer;
  expect([debts[customerId], reports.today.customersOwe]).toEqual([debt, debt]);
  return debt;
};

const shop = async (): Promise<TestApp> => {
  const app = await seededApp();
  await addCustomers(app);
  return app;
};

describe("a return of a sale on account", () => {
  it("RF-VE-08, RF-CC-04: one of two comes back: the other is owed", async () => {
    const app = await shop();
    await bringBack(app, await buy(app, 2), 1);
    expect(await debtOf(app)).toBe(12_000);
    expect((await accountOf(app)).lines.map(({ quantity }) => quantity)).toEqual([1]);
  });

  it("RF-VE-08, RF-CC-02: all of it comes back, in two times: nothing is owed nor listed", async () => {
    const app = await shop();
    const saleId = await buy(app, 2);
    await bringBack(app, saleId, 1);
    await bringBack(app, saleId, 1);
    expect(await debtOf(app)).toBe(0);
    expect((await accountOf(app)).lines).toEqual([]);
  });

  it("RF-CC-04: once the list went up, it lowers what that unit owes today", async () => {
    const app = await shop();
    const saleId = await buy(app, 2);
    await raiseList(app, 1.5);
    expect(await debtOf(app)).toBe(36_000);
    await bringBack(app, saleId, 1);
    expect(await debtOf(app)).toBe(18_000);
  });

  it("RF-CC-05: paid in part before, what was paid counts for what is left", async () => {
    const app = await shop();
    const saleId = await buy(app, 2);
    await pay(app, 5000);
    await bringBack(app, saleId, 1);
    expect(await debtOf(app)).toBe(7000);
    // What is owed can be paid, and settles it.
    await pay(app, 7000);
    expect(await debtOf(app)).toBe(0);
  });

  it("RF-CC-05: what is left was already paid: it is settled, and a new list does not bring it back", async () => {
    const app = await shop();
    const saleId = await buy(app, 2);
    await pay(app, 12_000);
    await bringBack(app, saleId, 1);
    expect(await debtOf(app)).toBe(0);
    await raiseList(app, 1.5);
    expect(await debtOf(app)).toBe(0);
    expect((await accountOf(app)).payments.map(({ covered }) => covered)).toEqual(["Compra del 16/12"]);
  });

  it("RF-CC-05: more was paid than what is left: the other purchase of that day is owed whole", async () => {
    const app = await shop();
    const saleId = await buy(app, 2);
    app.setNow("2026-12-16T16:00:00.000Z");
    await buy(app, 1);
    await pay(app, 15_000);
    await bringBack(app, saleId, 1);
    expect(await debtOf(app)).toBe(12_000);
  });

  it("RF-CC-05: of a sale already paid, the debt of the others does not change", async () => {
    const app = await shop();
    const saleId = await buy(app, 1);
    await pay(app, 12_000);
    await buy(app, 2);
    await bringBack(app, saleId, 1);
    expect(await debtOf(app)).toBe(24_000);
  });
});

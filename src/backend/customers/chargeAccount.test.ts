// Charging a customer's account against the real server (CU-14, RF-CC-03, RF-CC-04, RF-CC-05; ADR-0022 §5,
// ADR-0027 §3): all or part of what it owes today, the oldest purchases first.
import { describe, expect, it } from "vitest";
import type { TestApp } from "@backend/app/testApp";
import { accountOf, answer, customerIds, customersApp, listOf, post, postKeyed } from "./customersFixtures";

const charge = (app: TestApp, amount: number, key: string = crypto.randomUUID()): Promise<Response> =>
  postKeyed(app, "charge", { body: { customerId: customerIds.ruiz, amount, method: "transfer" }, key });
const imputations = (app: TestApp) =>
  app.db
    .selectFrom("account_imputation")
    .select(["sale_id", "amount_cents", "is_settled"])
    .orderBy("amount_cents")
    .execute();

// Ruiz owes $ 44.614 of the 01/11 purchase (paid $ 20.000 of it) and $ 34.130,95 of the 11/11 one.
describe("a payment to an account (POST /api/customers/charge)", () => {
  it("RF-CC-05: a part pays the oldest purchase first; it stays owed in part", async () => {
    const app = await customersApp();
    const paid = await answer(await charge(app, 10000));
    expect([paid.customer.debt, paid.paidInPart, paid.lines.length]).toEqual([68745, { "01/11": 30000 }, 3]);
    expect(paid.payments[0]).toEqual({
      date: "16/12",
      amount: 10000,
      method: "transfer",
      covered: "Compra del 01/11 (en parte)",
    });
  });

  it("RF-CC-05: what is left goes on to the next one; the purchase paid in full leaves the account", async () => {
    const app = await customersApp();
    const paid = await answer(await charge(app, 50000));
    expect([paid.customer.debt, paid.paidInPart, paid.lines.map(({ date }) => date)]).toEqual([
      28745,
      { "11/11": 5386 },
      ["11/11", "11/11"],
    ]);
    expect(paid.payments[0]?.covered).toBe("Compras del 01/11, 11/11 (en parte)");
    expect(
      (await imputations(app)).map(({ amount_cents, is_settled }) => [amount_cents, is_settled]),
    ).toEqual([
      [538_600, 0],
      [2_000_000, 0],
      [4_461_400, 1],
    ]);
  });

  it("RF-CC-03: all it owes: up to date, and the month's collected adds it", async () => {
    const app = await customersApp();
    const paid = await answer(await charge(app, 78745));
    expect([paid.customer.debt, paid.lines, paid.paidInPart, paid.customer.daysWithoutPaying]).toEqual([
      0,
      [],
      {},
      null,
    ]);
    expect((await listOf(app)).collected.at(-1)).toEqual({ month: "Dic", amount: 98745 });
  });

  it("RF-CC-04: a price that rose since the purchase is charged at today's", async () => {
    const app = await customersApp();
    await app.db
      .updateTable("product")
      .set({ list_price_e4: 10_000_000 })
      .where("name", "like", "Cable%")
      .execute();
    const data = await accountOf(app, customerIds.ruiz);
    // 30 m × $ 1.000 × 2 × 1,21 − $ 20.000, + the 11/11 purchase.
    expect(data?.account.customer.debt).toBe(Math.round(72600 - 20000 + 34130.954));
  });

  it("RF-CC-03: more than what is owed today is refused, and nothing is written", async () => {
    const app = await customersApp();
    const refused = await charge(app, 78_746);
    expect([refused.status, ((await refused.json()) as { code: string }).code]).toEqual([
      409,
      "debt_changed",
    ]);
    const data = await accountOf(app, customerIds.ruiz);
    expect([data?.account.customer.debt, data?.account.payments.length]).toEqual([78_745, 1]);
  });

  it("ADR-0028 §6: repeated with the same Idempotency-Key, it is paid once", async () => {
    const app = await customersApp();
    await charge(app, 10000, "pay-1");
    const again = await answer(await charge(app, 10000, "pay-1"));
    expect([again.customer.debt, again.payments.length]).toEqual([68745, 2]);
  });

  it.each([
    ["a customer who owes nothing", { customerId: customerIds.gomez, amount: 100, method: "cash" }, 409],
    ["no such customer", { customerId: "nadie", amount: 100, method: "cash" }, 404],
    ["an amount of 0", { customerId: customerIds.ruiz, amount: 0, method: "cash" }, 400],
    [
      "by card (only cash, Mercado Pago or transfer)",
      { customerId: customerIds.ruiz, amount: 100, method: "debit" },
      400,
    ],
  ])("RF-CC-03: %s is not charged", async (_, body, status) => {
    const app = await customersApp();
    expect((await post(app, "charge", body)).status).toBe(status);
    expect(await app.db.selectFrom("account_payment").select("id").execute()).toHaveLength(1);
  });
});

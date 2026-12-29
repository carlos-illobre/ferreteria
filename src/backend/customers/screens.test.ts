// The screens of Clientes y cuenta corriente against the real server (CU-14, RF-CC-02, RF-CC-04, RF-CC-05, RF-CC-07,
// RF-VE-04): the list with what each customer owes at today's prices, one account with its calculation, and the
// debts Vender shows.
import { describe, expect, it } from "vitest";
import { testApp } from "@backend/app/testApp";
import { accountOf, customerIds, customersApp, listOf } from "./customersFixtures";

describe("the list (GET /api/customers/customers)", () => {
  it("RF-CC-02, RF-CC-04, RF-CC-07: by name, each with its debt today, its last purchase and the blocked", async () => {
    const { customers } = await listOf(await customersApp());
    expect(
      customers.map(({ name, initials, debt, isBlocked, lastPurchase, daysWithoutPaying }) => [
        ...[name, initials, debt, isBlocked, lastPurchase, daysWithoutPaying],
      ]),
    ).toEqual([
      ["Constructora Los Álamos", "CL", 0, false, "Todavía no compró", null],
      ["Electricidad Don Tito", "ED", 22797, false, "Hace 33 días", 33],
      ["Herrería Hermanos Gómez", "HH", 0, false, "Todavía no compró", null],
      // 30 m × $ 2.153,80 − $ 20.000 paid, + 4 × $ 4.787,79 + 2 × $ 7.590,57: paid a week ago, after buying.
      ["Plomería Ruiz", "PR", 78946, false, "Hace 35 días", 7],
      ["Vecino de la esquina", "VD", 12493, true, "Hace 41 días", 41],
    ]);
    expect(customers[0]).toMatchObject({ invoiceType: "A", cuit: "30-00000000-0", canUseAccount: false });
  });

  it("RF-CC-03: what the accounts collected in each of the last six months, this one last", async () => {
    expect((await listOf(await customersApp())).collected).toEqual(
      ["Jul", "Ago", "Sep", "Oct", "Nov", "Dic"].map((month) => ({
        month,
        amount: month === "Dic" ? 20000 : 0,
      })),
    );
  });

  it("CU-14: without customers, an empty list and nothing collected", async () => {
    const { customers, collected } = await listOf(await testApp());
    expect([customers, collected.map(({ amount }) => amount)]).toEqual([[], [0, 0, 0, 0, 0, 0]]);
  });
});

describe("one account (GET /api/customers/customer/<id>)", () => {
  it("RF-CC-02, RF-CC-04, RF-CC-05: the lines newest first, what was paid in part, the payments", async () => {
    const data = await accountOf(await customersApp(), customerIds.ruiz);
    expect(
      data?.account.lines.map(({ date, quantity, takenPrice, markup }) => [
        date,
        quantity,
        takenPrice,
        markup,
      ]),
    ).toEqual([
      ["11/11", 4, 4787.7885, 80],
      ["11/11", 2, 7590.572, 100],
      ["01/11", 30, 2153.8, 100],
    ]);
    expect(data?.account.paidInPart).toEqual({ "01/11": 20000 });
    expect(data?.account.payments).toEqual([
      { date: "09/12", amount: 20000, method: "cash", covered: "Compra del 01/11 (en parte)" },
    ]);
    expect(data?.today).toBe("16/12");
  });

  it("RF-CC-04: the products of its lines, with what prices them today and the unit they are sold by", async () => {
    const data = await accountOf(await customersApp(), customerIds.ruiz);
    expect(data?.products.find(({ name }) => name.startsWith("Cable"))).toMatchObject({
      supplier: "3GE",
      unit: "m",
      listPrice: 890,
      listIncludesVat: false,
      vatRate: 21,
      lastOrderDiscount: null,
      photoUrl: null,
    });
  });

  it("RF-CC-04 [OK]: sold at a manual price, how much the cost rose since: $ 10.000 then, $ 11.398,32 today", async () => {
    const data = await accountOf(await customersApp(), customerIds.donTito);
    expect(data?.account.lines).toEqual([
      expect.objectContaining({
        takenPrice: 20000,
        manualPrice: 20000,
        costRise: expect.closeTo(13.98321, 5),
      }),
    ]);
    expect(data?.account.customer.debt).toBe(22797);
  });

  it("RF-PR-08: a provisional product read without a price has a list of 0 until its list comes", async () => {
    const app = await customersApp();
    await app.db
      .updateTable("product")
      .set({ list_price_e4: null })
      .where("name", "like", "Cable%")
      .execute();
    const data = await accountOf(app, customerIds.ruiz);
    expect(data?.products.find(({ name }) => name.startsWith("Cable"))?.listPrice).toBe(0);
  });

  it("RF-CC-06: a blocked customer says since when", async () => {
    const data = await accountOf(await customersApp(), customerIds.neighbour);
    expect([data?.account.customer.isBlocked, data?.account.blockedSince]).toEqual([true, "01/12"]);
  });

  it("CU-14: no such customer answers null", async () => {
    expect(await accountOf(await customersApp(), "nadie")).toBeNull();
  });
});

describe("the debts for Vender (GET /api/customers/debts)", () => {
  it("RF-VE-04, RF-CC-04: what each customer owes today, by its id", async () => {
    const debts = await (await (await customersApp()).request("/api/customers/debts")).json();
    expect(debts).toEqual({
      [customerIds.losAlamos]: 0,
      [customerIds.ruiz]: 78946,
      [customerIds.donTito]: 22797,
      [customerIds.neighbour]: 12493,
      [customerIds.gomez]: 0,
    });
  });
});

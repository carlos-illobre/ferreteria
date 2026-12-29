// Tests only (ADR-0046): a customer's account worked through the real server, as the shop does it: purchases in Vender, from
// the notebook and without internet, lists, orders, payments and returns; and what each screen says is owed.
import { expect } from "vitest";
import { postJson } from "@backend/app/postJson";
import type { TestApp } from "@backend/app/testApp";
import type { AccountPaymentMethod, CustomerAccount, CustomersData } from "@shared/customers/types";
import type { ReportsData } from "@shared/reports/types";
import { expectedWith } from "@shared/sales/cashTotals";
import type { SalesDay } from "@shared/sales/types";
import type { ChargeLine } from "@shared/sell/types";
import { returnAsSaid, voidAsSaid } from "./givenBackFixtures";
import { doneAt, setUp, wrenchSale } from "./offlineSaleFixtures";
import { addOrder, customerIds, ids, line, sale, suppliers } from "./sellFixtures";

const customerId = customerIds.account;
const account = { paymentMethod: "account", customerId } as const;

export interface NewList {
  productId: string;
  // In pesos.
  price: number;
  at: string;
  isWithVat?: boolean;
}

export interface DebtShop {
  app: TestApp;
  // Each one answers the sale's id.
  buy: (lines: ChargeLine[]) => Promise<string>;
  buyOnPaper: (line: { productId: string; quantity: number; price: number }, day?: string) => Promise<string>;
  buyOffline: (line: ChargeLine, at: string) => Promise<string>;
  order: (productId: string, discount: number) => Promise<void>;
  importList: (list: NewList) => Promise<void>;
  pay: (amount: number, method?: AccountPaymentMethod) => Promise<void>;
  bringBack: (saleId: string, position: number, quantity: number) => Promise<Response>;
  voidSale: (saleId: string) => Promise<Response>;
  // A sale paid at once.
  sellAtCounter: (sold: { means: AccountPaymentMethod; price: number; quantity: number }) => Promise<string>;
  // What the cash of a day should hold by each means.
  holds: (day: string) => Promise<Record<AccountPaymentMethod, number>>;
  // What each means keeps of the payments: paid less given back; their sum, the same in Clientes and in Reportes.
  kept: () => Promise<Record<AccountPaymentMethod, number>>;
  // The same in Clientes, in Vender and in Reportes.
  debt: () => Promise<number>;
}

const importInto = async ({ db }: TestApp, id: string, list: NewList): Promise<void> => {
  const { productId, price, at, isWithVat = false } = list;
  const now_e4 = Math.round(price * 10_000);
  const { list_price_e4: before_e4 } = await db
    .selectFrom("product")
    .select("list_price_e4")
    .where("id", "=", productId)
    .executeTakeFirstOrThrow();
  await db
    .insertInto("list_import")
    .values({
      ...{ id, supplier_id: suppliers.erpa, file_name: "Lista.xlsx", imported_at: at, day: at.slice(0, 10) },
      ...{ product_count: 1, new_count: 0, up_count: 1, down_count: 0, gone_count: 0, unread_count: 0 },
      ...{ average_change_e2: 0, is_with_vat: isWithVat ? 1 : 0 },
    })
    .execute();
  // Only a price that moved goes to the history (RF-LP-07).
  if (before_e4 !== now_e4)
    await db
      .insertInto("list_price_change")
      .values({ import_id: id, product_id: productId, before_e4, now_e4 })
      .execute();
  await db
    .updateTable("product")
    .set({ list_price_e4: now_e4, is_list_with_vat: isWithVat ? 1 : 0 })
    .where("id", "=", productId)
    .execute();
};

const orderOf = async (app: TestApp, number: number, given: [string, number]): Promise<void> => {
  const [product_id, discount] = given;
  const sentDay = `2026-12-${String(number).padStart(2, "0")}`;
  await addOrder(app, { number, status: "sent", discountE2: discount * 100, sentDay });
  await app.db
    .updateTable("purchase_order_line")
    .set({ product_id })
    .where("order_id", "=", `order-${number}`)
    .execute();
};

const debtOf = async (app: TestApp): Promise<number> => {
  const read = async <T>(path: string): Promise<T> => (await app.request(path)).json() as Promise<T>;
  const debts = await read<Record<string, number>>("/api/customers/debts");
  const { today } = await read<ReportsData>("/api/reports/reports?month=2026-12");
  const { customer } = (await read<{ account: CustomerAccount }>(`/api/customers/customer/${customerId}`))
    .account;
  expect([debts[customerId], today.customersOwe]).toEqual([customer.debt, customer.debt]);
  return customer.debt;
};

const heldOn = async ({ request }: TestApp, day: string): Promise<Record<AccountPaymentMethod, number>> => {
  const shown = (await (await request(`/api/sales/day?date=${day}`)).json()) as SalesDay;
  const of = (method: AccountPaymentMethod): number => expectedWith(shown, method, 0);
  return { cash: of("cash"), mp: of("mp"), transfer: of("transfer") };
};

const keptIn = async ({ db, request }: TestApp): Promise<Record<AccountPaymentMethod, number>> => {
  const paid = await db
    .selectFrom("account_payment")
    .select(["id", "payment_method", "amount_cents"])
    .execute();
  const back = await db.selectFrom("account_refund").select(["payment_id", "amount_cents"]).execute();
  const kept = { cash: 0, mp: 0, transfer: 0 };
  for (const { id, payment_method, amount_cents } of paid) {
    const given = back.filter(({ payment_id }) => payment_id === id);
    kept[payment_method] += given.reduce((left, each) => left - each.amount_cents, amount_cents) / 100;
  }
  const read = async <T>(path: string): Promise<T> => (await request(path)).json() as Promise<T>;
  const total = kept.cash + kept.mp + kept.transfer;
  const { periods } = await read<ReportsData>("/api/reports/reports?month=2026-12");
  const { collected } = await read<CustomersData>("/api/customers/customers");
  expect(Math.abs(periods.month.collectedFromCustomers - total)).toBeLessThanOrEqual(0.51);
  expect(collected.at(-1)?.amount).toBeCloseTo(total, 2);
  return kept;
};

export const debtShop = async (): Promise<DebtShop> => {
  const { app, device } = await setUp();
  const made = { orders: 0, lists: 0, offline: 0 };
  const post = async <T>(path: string, body: unknown): Promise<T> => {
    const response = await app.request(path, postJson(body));
    expect(response.status).toBe(200);
    return response.json() as Promise<T>;
  };
  return {
    app,
    buy: async (lines) => (await post<{ saleId: string }>("/api/sell/charge", sale(lines, account))).saleId,
    buyOnPaper: async (line, day = "2026-12-16") => {
      const paper = { day, sales: [{ lines: [line], invoiceType: "B", ...account }], reading: null };
      return (await post<{ saleIds: [string] }>("/api/sales/paper", paper)).saleIds[0];
    },
    buyOffline: async (line, at) => {
      const id = `019413f0-0000-7000-8000-${String((made.offline += 1)).padStart(12, "0")}`;
      const data = { ...wrenchSale, ...account, lines: [line], total: line.unitPrice };
      expect((await device.send(device.seal({ id, data, doneAt: doneAt(at) }))).result).toBe("recorded");
      return id;
    },
    order: (productId, discount) => orderOf(app, (made.orders += 1), [productId, discount]),
    importList: (list) => importInto(app, `import-${(made.lists += 1)}`, list),
    pay: async (amount, method = "cash") =>
      void (await post("/api/customers/charge", { customerId, amount, method })),
    bringBack: (saleId, position, quantity) => returnAsSaid(app, saleId, { position, quantity }),
    voidSale: (saleId) => voidAsSaid(app, saleId),
    sellAtCounter: async ({ means, price, quantity }) => {
      const lines = [line(ids.wrench, { manualPrice: price, quantity })];
      const sent = sale(lines, { paymentMethod: means });
      return (await post<{ saleId: string }>("/api/sell/charge", sent)).saleId;
    },
    holds: (day) => heldOn(app, day),
    kept: () => keptIn(app),
    debt: () => debtOf(app),
  };
};

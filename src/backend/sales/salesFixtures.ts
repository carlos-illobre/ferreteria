// Tests only (ADR-0046): the server with the common invented products and what the tests of Ventas del día y caja
// add on top: sales of the test day written as Vender writes them, customers, and how the tests post an action,
// read the screen and another day.
import { postJson } from "@backend/app/postJson";
import { seededApp, seededAt } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import { commonIds } from "@backend/db/seed/commonIds";
import { webpPhoto } from "@backend/reading/testReading";
import type { PaymentMethodId } from "@shared/sell/types";
import type { SalesData, SalesDay } from "@shared/sales/types";

export const { products: ids } = commonIds;

export interface SalesApp extends TestApp {
  post: (action: string, body: unknown, headers?: Record<string, string>) => Promise<Response>;
  screen: () => Promise<SalesData>;
  day: (date: string) => Promise<SalesDay>;
  readPhoto: () => Promise<Response>;
  stock: (productId: string) => Promise<number>;
  anomalies: () => Promise<
    { type: string; subject: string; data: string | null; closed_at: string | null }[]
  >;
}

export interface TestSale {
  id: string;
  // ISO instant; null: a paper sale.
  soldAt?: string | null;
  day?: string;
  total: number;
  paymentMethod?: PaymentMethodId;
  customerId?: string | null;
  // [productId, quantity, unit price]
  lines: [string, number, number][];
}

// A sale as Vender writes it; its stock is not taken (the tests look at what comes back).
export const addSale = async ({ db }: TestApp, given: TestSale): Promise<void> => {
  const sale = {
    soldAt: seededAt,
    day: "2026-12-16",
    paymentMethod: "cash" as const,
    customerId: null,
    ...given,
  };
  await db
    .insertInto("sale")
    .values({
      ...{ id: sale.id, sold_at: sale.soldAt, day: sale.day, is_paper: sale.soldAt ? 0 : 1 },
      ...{ payment_method: sale.paymentMethod, invoice_type: "B", customer_id: sale.customerId },
      ...{ surcharge_e2: 0, total_cents: sale.total * 100, voided_at: null, void_reason: null },
      created_at: sale.soldAt ?? seededAt,
    })
    .execute();
  await db
    .insertInto("sale_line")
    .values(
      sale.lines.map(([productId, quantity, price], position) => ({
        ...{ id: `${sale.id}-${position}`, sale_id: sale.id, position, product_id: productId },
        ...{ quantity_milli: quantity * 1000, unit_price_e4: price * 10_000, unit_cost_e4: 0 },
        ...{ markup_e2: 50_00, is_manual_price: 0 as const, supplier_discount_e2: null },
      })),
    )
    .execute();
};

export const customerIds = {
  account: "customer-account",
  plain: "customer-plain",
  blocked: "customer-blocked",
};

// RF-VE-04, RF-CC-06: one who buys on account, one who cannot, one blocked.
export const addCustomers = async ({ db }: TestApp): Promise<void> => {
  const row = {
    description: "",
    logo_hash: null,
    cuit: null,
    created_at: seededAt,
    invoice_type: "B" as const,
  };
  await db
    .insertInto("customer")
    .values([
      { ...row, id: customerIds.account, name: "Plomería Ruiz", can_use_account: 1, blocked_at: null },
      {
        ...row,
        id: customerIds.plain,
        name: "Constructora Los Álamos",
        can_use_account: 0,
        blocked_at: null,
      },
      { ...row, id: customerIds.blocked, name: "Metalúrgica Sur", can_use_account: 1, blocked_at: seededAt },
    ])
    .execute();
};

export const testSales = async (): Promise<SalesApp> => {
  const app = await seededApp();
  const json = async <T>(path: string): Promise<T> => (await app.request(path)).json() as Promise<T>;
  return {
    ...app,
    post: (action, body, headers) => app.request(`/api/sales/${action}`, postJson(body, headers)),
    screen: () => json("/api/sales/sales"),
    day: (date) => json(`/api/sales/day?date=${date}`),
    readPhoto: () =>
      app.request("/api/sales/readNotebook", {
        method: "POST",
        body: webpPhoto(5),
        headers: { "Content-Type": "image/webp" },
      }),
    stock: async (productId) => {
      const row = await app.db
        .selectFrom("product")
        .select("stock_milli")
        .where("id", "=", productId)
        .executeTakeFirstOrThrow();
      return row.stock_milli / 1000;
    },
    anomalies: () =>
      app.db.selectFrom("anomaly").select(["type", "subject", "data", "closed_at"]).orderBy("id").execute(),
  };
};

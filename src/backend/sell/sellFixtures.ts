// Tests only (ADR-0046): the server with the common invented products and what Vender's tests add on top: a
// line priced as the device prices it, a customer and an order that leaves a discount.
import { testApp, type TestApp } from "@backend/app/testApp";
import { seed } from "@backend/db/seed/common";
import { commonIds } from "@backend/db/seed/commonIds";
import { commonProducts } from "@backend/db/seed/commonProducts";
import { lineUnitPrice } from "@shared/sell/lineUnitPrice";
import type { ChargeLine, ChargeSale } from "@shared/sell/types";

export const { products: ids, suppliers } = commonIds;
const at = "2026-12-16T15:00:00.000Z";

export const sellApp = async (): Promise<TestApp> => {
  const app = await testApp();
  await seed(app.db, new Date(at));
  return app;
};

export const post = (body: unknown, headers: Record<string, string> = {}): RequestInit => ({
  method: "POST",
  body: JSON.stringify(body),
  headers: { "Content-Type": "application/json", ...headers },
});

// The common products' lists do not include VAT (21 %); `lastOrderDiscount` is the one the device knows.
const listPriceOf = (productId: string): number =>
  commonProducts.find(({ id }) => id === productId)?.listPrice ?? 0;

export const line = (
  productId: string,
  { lastOrderDiscount = null, ...given }: Partial<ChargeLine> & { lastOrderDiscount?: number | null } = {},
): ChargeLine => {
  const facts = {
    id: productId,
    listPrice: listPriceOf(productId),
    listIncludesVat: false,
    vatRate: 21,
    lastOrderDiscount,
  };
  const intent = { productId, quantity: 1, markup: 50, manualPrice: null, supplierDiscount: null, ...given };
  return { unitPrice: lineUnitPrice(intent, facts) ?? 0, ...intent };
};

export const sale = (lines: ChargeLine[], change: Partial<ChargeSale> = {}): ChargeSale => ({
  lines,
  paymentMethod: "cash",
  invoiceType: "B",
  customerId: null,
  ...change,
});

export const customerIds = {
  account: "customer-account",
  plain: "customer-plain",
  blocked: "customer-blocked",
};

// RF-VE-03, RF-VE-04, RF-CC-06: one who buys on account, one who cannot, one blocked.
export const addCustomers = async ({ db }: TestApp): Promise<void> => {
  const row = { description: "", logo_hash: null, cuit: null, created_at: at };
  await db
    .insertInto("customer")
    .values([
      {
        ...row,
        id: customerIds.account,
        name: "Plomería Ruiz",
        invoice_type: "B",
        can_use_account: 1,
        blocked_at: null,
      },
      {
        ...row,
        id: customerIds.plain,
        name: "Constructora Los Álamos",
        invoice_type: "A",
        can_use_account: 0,
        blocked_at: null,
      },
      {
        ...row,
        id: customerIds.blocked,
        name: "Metalúrgica Sur",
        invoice_type: "A",
        can_use_account: 1,
        blocked_at: at,
      },
    ])
    .execute();
};

// RF-PR-08: an order to ERPA with the wrench, sent (or still a draft) with its discount.
export const addOrder = async (
  { db }: TestApp,
  order: { number: number; status: "draft" | "sent"; discountE2: number; sentDay: string | null },
): Promise<void> => {
  const orderId = `order-${order.number}`;
  await db
    .insertInto("purchase_order")
    .values({
      id: orderId,
      number: order.number,
      supplier_id: suppliers.erpa,
      status: order.status,
      discount_e2: order.discountE2,
      created_at: at,
      created_day: "2026-12-16",
      sent_day: order.sentDay,
    })
    .execute();
  await db
    .insertInto("purchase_order_line")
    .values({
      id: `${orderId}-line`,
      order_id: orderId,
      position: 0,
      product_id: ids.wrench,
      list_price_e4: 94_201_000,
      quantity_milli: 1000,
      discount_e2: null,
      received_milli: 0,
    })
    .execute();
};

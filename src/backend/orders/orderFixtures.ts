// Tests only (ADR-0046): the server with the common invented products, and what Pedidos' tests add on top: minimum
// stocks (RF-IN-07), an offer in force and one expired (RF-LP-16), and helpers to act on orders.
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import { commonIds } from "@backend/db/seed/commonIds";
import type { Order, OrderScreenData, OrdersData, SaveDraft } from "@shared/orders/types";

export const { products: ids, suppliers } = commonIds;

// [product, stock minimum, offer price, offer until]
const facts = [
  [ids.wrench, 6000, null, null],
  [ids.superglue, 12_000, 65_000_000, "2026-12-20"],
  [ids.tape, null, 20_000_000, "2026-12-10"],
  [ids.cable, 100_000, null, null],
  [ids.silicone, 10_000, null, null],
] as const;

export const ordersApp = async (): Promise<TestApp> => {
  const app = await seededApp();
  for (const [id, min, offer, until] of facts)
    await app.db
      .updateTable("product")
      .set({ min_stock_milli: min, offer_price_e4: offer, offer_until_day: until })
      .where("id", "=", id)
      .execute();
  return app;
};

export const ordersData = async ({ request }: TestApp): Promise<OrdersData> =>
  (await (await request("/api/orders/orders")).json()) as OrdersData;

export const orderData = async ({ request }: TestApp, id: string): Promise<OrderScreenData | null> =>
  (await (await request(`/api/orders/order/${id}`)).json()) as OrderScreenData | null;

export const postNew = async ({ request }: TestApp, supplier: string): Promise<Order> =>
  (await (await request("/api/orders/new", postJson({ supplier }))).json()) as Order;

// ERPA's draft with the wrench and the superglue.
export const erpaDraft = async (app: TestApp, change: Partial<SaveDraft> = {}): Promise<Order> => {
  const { id } = await postNew(app, "ERPA");
  const draft: SaveDraft = {
    orderId: id,
    discount: 10,
    expectedOn: "2026-12-19",
    lines: [
      { productId: ids.wrench, quantity: 6, discount: null },
      { productId: ids.superglue, quantity: 12, discount: 15 },
    ],
    ...change,
  };
  return (await (await app.request("/api/orders/draft", postJson(draft))).json()) as Order;
};

// RF-CO-05: a sent order's discounts corrected, its lines' too.
export const postCorrect = (
  app: TestApp,
  given: {
    orderId: string;
    discounts: number[];
    lines?: { productId: string; discounts: number[] | null }[];
  },
): Promise<Response> => app.request("/api/orders/discounts", postJson({ lines: [], ...given }));

export const postSend = async (app: TestApp, orderId: string, expectedOn = "2026-12-19"): Promise<Response> =>
  app.request("/api/orders/send", postJson({ orderId, expectedOn }));

export const postStatus = async (
  app: TestApp,
  change: { orderId: string; from: string; to: string },
): Promise<Response> => app.request("/api/orders/status", postJson(change));

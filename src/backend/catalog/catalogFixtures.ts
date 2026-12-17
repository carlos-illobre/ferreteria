// Tests only (ADR-0046): the server with the common invented products, and what the catalog's tests add on
// top: a provisional product, a supplier's list in force, an order and a WebP file.
import { bumpCatalogVersion } from "@backend/app/bumpCatalogVersion";
import { testApp, type TestApp } from "@backend/app/testApp";
import { seed } from "@backend/db/seed/common";
import { commonIds } from "@backend/db/seed/commonIds";

export const { products: ids, suppliers } = commonIds;
export const provisionalId = "00000000-0000-7000-8000-000000000901";
const at = "2026-12-16T15:00:00.000Z";

export const catalogApp = async (): Promise<TestApp> => {
  const app = await testApp();
  await seed(app.db, new Date(at));
  return app;
};

// RF-CO-08: read from a delivery note, without code, brand, presentation nor price.
export const addProvisional = async ({ db }: TestApp): Promise<void> => {
  await db
    .insertInto("product")
    .values({
      id: provisionalId,
      supplier_id: suppliers.erpa,
      name: "Llave de paso 1/2",
      search_text: "llave de paso 1/2",
      is_list_with_vat: 1,
      vat_rate_e2: 1050,
      status: "provisional",
      stock_milli: 2500,
      is_counted: 1,
      supplier_price_e4: 15_000_000,
      last_markup_e2: 5000,
      catalog_version: 0,
      created_at: "2026-12-10T13:00:00.000Z",
    })
    .execute();
  await db.transaction().execute((trx) => bumpCatalogVersion(trx, [provisionalId]));
};

// RF-LP-18: the list in force of a supplier, imported on 14/12 at 23:30 in Argentina.
export const addCurrentSheet = async ({ db }: TestApp, supplierId: string): Promise<void> => {
  await db
    .insertInto("supplier_sheet")
    .values({
      id: `sheet-${supplierId}`,
      supplier_id: supplierId,
      file_hash: "0".repeat(64),
      file_kind: "xlsx",
      file_name: "lista.xlsx",
      state: "current",
      uploaded_at: "2026-12-15T02:30:00.000Z",
      imported_at: "2026-12-15T02:30:00.000Z",
      product_count: 1,
      offer_count: 0,
    })
    .execute();
};

export interface OrderOf {
  number: number;
  status: "draft" | "sent";
  sentDay: string | null;
  discountE2: number;
  lineDiscountE2: number | null;
}

// RF-CO-05: an order to ERPA with one line of the wrench.
export const addOrder = async ({ db }: TestApp, order: OrderOf): Promise<void> => {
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
      discount_e2: order.lineDiscountE2,
      received_milli: 0,
    })
    .execute();
};

// A file the server takes for WebP (ADR-0026 §1); `seed` makes each one different.
export const webp = (seed = 0): Uint8Array => {
  const file = new Uint8Array(64);
  file.set([..."RIFF"].map((char) => char.charCodeAt(0)));
  file.set(
    [..."WEBP"].map((char) => char.charCodeAt(0)),
    8,
  );
  file[63] = seed;
  return file;
};

export const post = (body: unknown, headers: Record<string, string> = {}): RequestInit => ({
  method: "POST",
  body: JSON.stringify(body),
  headers: { "Content-Type": "application/json", ...headers },
});

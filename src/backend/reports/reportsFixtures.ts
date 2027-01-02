// Tests only (ADR-0046): the server with the common invented products and what the tests of Reportes add on top,
// written straight to the tables the other screens write: sales with their lines and returns, and any other row
// (fixed costs, supplier invoices, receivings, account payments, anomalies); and how the tests read the screen.
import type { Insertable } from "kysely";
import { seededApp } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import type { Database } from "@backend/db/schema";
import { commonIds } from "@backend/db/seed/commonIds";
import type { ReportsData } from "@shared/reports/types";
import type { InvoiceType, PaymentMethodId } from "@shared/sell/types";

export const { products: ids, suppliers } = commonIds;

export type Row<Table extends keyof Database> = Insertable<Database[Table]>;

export interface ReportsApp extends TestApp {
  screen: () => Promise<ReportsData>;
  add: <Table extends keyof Database>(table: Table, rows: Row<Table>[]) => Promise<void>;
}

export const reportsApp = async (): Promise<ReportsApp> => {
  const app = await seededApp();
  return {
    ...app,
    screen: async () => (await app.request("/api/reports/reports")).json() as Promise<ReportsData>,
    add: async (table, rows) => {
      if (rows.length) await app.db.insertInto(table).values(rows).execute();
    },
  };
};

export interface TestSale {
  id: string;
  day: string;
  // The time on the shop's clock («17:25»); null: a paper sale.
  time: string | null;
  total: number;
  method?: PaymentMethodId;
  invoice?: InvoiceType;
  customerId?: string;
  isVoided?: boolean;
  isManual?: boolean;
  // RF-RE-06: the user who charged it.
  soldBy?: string;
  // [productId, quantity, unit price, unit cost]
  lines: [string, number, number, number][];
}

// A paper sale has no time (RF-VE-05).
const timesOf = ({ day, time }: TestSale): Pick<Row<"sale">, "sold_at" | "is_paper" | "created_at"> => {
  if (time === null) return { sold_at: null, is_paper: 1, created_at: `${day}T15:00:00.000Z` };
  const soldAt = new Date(`${day}T${time}:00-03:00`).toISOString();
  return { sold_at: soldAt, is_paper: 0, created_at: soldAt };
};

// RF-VE-08: voided the same day.
const voidOf = ({ day, isVoided }: TestSale): Pick<Row<"sale">, "voided_at" | "void_reason"> =>
  isVoided
    ? { voided_at: `${day}T20:00:00.000Z`, void_reason: "Error" }
    : { voided_at: null, void_reason: null };

const saleRow = (sale: TestSale): Row<"sale"> => {
  const { method = "cash", invoice = "B", customerId = null } = sale;
  return {
    ...{ id: sale.id, day: sale.day, ...timesOf(sale), ...voidOf(sale) },
    ...{ payment_method: method, invoice_type: invoice, customer_id: customerId },
    ...{ surcharge_e2: 0, total_cents: Math.round(sale.total * 100), charged_by: sale.soldBy ?? null },
  };
};

export const addSale = async (app: ReportsApp, sale: TestSale): Promise<void> => {
  await app.add("sale", [saleRow(sale)]);
  await app.add(
    "sale_line",
    sale.lines.map(([productId, quantity, price, cost], position) => ({
      ...{ id: `${sale.id}-${position}`, sale_id: sale.id, position, product_id: productId },
      ...{ quantity_milli: quantity * 1000, unit_price_e4: Math.round(price * 10_000) },
      ...{ unit_cost_e4: Math.round(cost * 10_000), markup_e2: sale.isManual ? null : 5000 },
      ...{ is_manual_price: sale.isManual ? (1 as const) : (0 as const), supplier_discount_e2: null },
    })),
  );
};

// RF-VE-08: some of one line comes back, maybe days later, with the money given back.
export const addReturn = async (
  app: ReportsApp,
  given: { saleId: string; line: number; quantity: number; amount: number; day: string },
): Promise<void> => {
  const id = `${given.saleId}-back-${given.line}`;
  const created_at = `${given.day}T15:00:00.000Z`;
  await app.add("sale_return", [
    {
      id,
      sale_id: given.saleId,
      reason: "Falla",
      amount_cents: given.amount * 100,
      created_at,
      day: given.day,
    },
  ]);
  await app.add("sale_return_line", [
    { return_id: id, sale_line_id: `${given.saleId}-${given.line}`, quantity_milli: given.quantity * 1000 },
  ]);
};

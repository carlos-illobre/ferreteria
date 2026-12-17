// Tests only (ADR-0046): what the tests of today's numbers of Reportes add on top of the common invented data: account
// sales and payments, provisional products, an order's discount, anomalies and supplier invoices.
import {
  addSale,
  ids,
  reportsApp,
  suppliers,
  type ReportsApp,
  type Row,
  type TestSale,
} from "./reportsFixtures";

const at = "2026-12-01T12:00:00.000Z";
const provisional = (id: string, linkedTo: string | null): Row<"product"> => ({
  ...{ id, supplier_id: suppliers.erpa, code: null, name: id, search_text: id, list_price_e4: null },
  ...{ is_list_with_vat: 0, vat_rate_e2: 2100, status: "provisional", stock_milli: 3000, is_counted: 1 },
  ...{ linked_product_id: linkedTo, catalog_version: 1, created_at: at },
});
const anomaly = (id: string, closed_at: string | null, reviewed_at: string | null): Row<"anomaly"> => ({
  ...{ id, type: "belowCost", key: id, subject: "Cable", data: null, origin_id: null, user_id: null },
  ...{ created_at: at, day: "2026-12-01", closed_at, reviewed_at },
});
const onAccount =
  (id: string, day: string, customerId: string) =>
  (line: TestSale["lines"][number], more = {}) => ({
    id,
    day,
    time: "10:00",
    total: 1,
    method: "account" as const,
    customerId,
    lines: [line],
    ...more,
  });

// RF-CC-04: the cable at today's list, 890 + 50 % + 21 % VAT; a manual price rises with the cost (10 %).
const addSales = async (app: ReportsApp): Promise<void> => {
  await app.add(
    "customer",
    ["c1", "c2"]
      .map((id) => ({ id, name: id, description: "", invoice_type: "B" as const }))
      .map((row) => ({
        ...row,
        logo_hash: null,
        cuit: null,
        can_use_account: 1 as const,
        blocked_at: null,
        created_at: at,
      })),
  );
  await app.add("product", [provisional("prov", null), provisional("linked", ids.cable)]);
  for (const each of [
    onAccount("a1", "2026-12-10", "c1")([ids.cable, 2, 2000, 1000]),
    onAccount("a2", "2026-12-12", "c1")([ids.wrench, 1, 10_000, (9420.1 * 1.21) / 1.1], { isManual: true }),
    onAccount("a3", "2026-12-01", "c1")([ids.cable, 100, 2000, 1000]),
    onAccount("a4", "2026-12-02", "c1")([ids.cable, 100, 2000, 1000], { isVoided: true }),
    onAccount("a5", "2026-12-03", "c1")([ids.tape, 1, 500, 0], { isManual: true }),
    onAccount("a6", "2026-12-04", "c1")(["prov", 1, 500, 0]),
    onAccount("a7", "2026-12-05", "c2")([ids.cable, 1, 2000, 1000]),
    {
      id: "i1",
      day: "2026-12-16",
      time: "09:00",
      total: 1,
      lines: [
        [ids.tape, 1, 1, 0],
        ["linked", 1, 1, 0],
      ],
    },
    { id: "i2", day: "2026-11-17", time: null, total: 1, lines: [[ids.tape, 1, 1, 0]] },
    { id: "i3", day: "2026-11-16", time: null, total: 1, lines: [[ids.cable, 1, 1, 0]] },
  ] satisfies TestSale[])
    await addSale(app, each);
};

// RF-CC-05: a payment that paid part of a2 and settled a3; RF-PR-08: an order's 10 % off the silicone.
const addPayments = async (app: ReportsApp): Promise<void> => {
  await app.add("account_payment", [
    {
      id: "p",
      customer_id: "c1",
      amount_cents: 1,
      payment_method: "cash",
      created_at: at,
      day: "2026-12-14",
    },
  ]);
  await app.add("account_imputation", [
    ...[{ payment_id: "p", sale_id: "a2", amount_cents: 300_000, is_settled: 0 as const }],
    ...[{ payment_id: "p", sale_id: "a3", amount_cents: 1, is_settled: 1 as const }],
  ]);
  await app.add("purchase_order", [
    {
      id: "o",
      number: 1,
      supplier_id: suppliers.ixnova,
      status: "sent",
      discount_e2: 1000,
      created_at: at,
      created_day: "2026-12-01",
      sent_day: "2026-12-01",
    },
  ]);
  await app.add("purchase_order_line", [
    {
      id: "ol",
      order_id: "o",
      position: 0,
      product_id: ids.silicone,
      list_price_e4: 1,
      quantity_milli: 1000,
      received_milli: 0,
    },
  ]);
};

const addOthers = async (app: ReportsApp): Promise<void> => {
  await app.db.updateTable("product").set({ stock_milli: -2000 }).where("id", "=", ids.superglue).execute();
  await app.add("anomaly", [
    anomaly("open", null, null),
    anomaly("closed", at, null),
    anomaly("reviewed", null, at),
  ]);
  const invoice = {
    supplier_id: suppliers.erpa,
    due_day: "2026-12-30",
    receiving_id: null,
    created_at: at,
    day: "2026-12-01",
  };
  await app.add("supplier_invoice", [
    ...[{ ...invoice, id: "unpaid", number: "A 1", total_cents: 5_000_000, paid_day: null }],
    ...[{ ...invoice, id: "paid", number: "A 2", total_cents: 7_000_000, paid_day: "2026-12-02" }],
  ]);
};

export const withToday = async (): Promise<ReportsApp> => {
  const app = await reportsApp();
  await addSales(app);
  await addPayments(app);
  await addOthers(app);
  return app;
};

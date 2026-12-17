// Tests only (ADR-0046): what the tests of the week, the month and the year of Reportes add on top of the common
// invented data: sales at the edges of the periods, fixed costs, supplier invoices, receivings and account payments.
import { addSale, ids, reportsApp, suppliers, type ReportsApp, type Row } from "./reportsFixtures";

const cost = ([id, category, amount, paid_day]: [
  string,
  string,
  number,
  string | null,
]): Row<"fixed_cost"> => ({
  ...{ id, category, name: category, amount_cents: amount * 100, paid_day, month: "2026-12" },
  ...{ is_recurring: 0, recurring_from_id: null, receipt_name: null, created_at: "2026-12-01T12:00:00.000Z" },
});

const invoice = (id: string, total: number, paid_day: string | null): Row<"supplier_invoice"> => ({
  ...{
    id,
    supplier_id: suppliers.erpa,
    number: `A 0001-${id}`,
    total_cents: total * 100,
    due_day: "2026-12-30",
  },
  ...{ paid_day, receiving_id: null, created_at: "2026-11-01T12:00:00.000Z", day: "2026-11-01" },
});

const receiving = async (app: ReportsApp, day: string, line: [string, number, number]): Promise<void> => {
  const [productId, quantity, price] = line;
  const created_at = `${day}T12:00:00.000Z`;
  await app.add("receiving", [
    { id: day, supplier_id: suppliers.erpa, order_id: null, number: day, note_day: day, created_at, day },
  ]);
  await app.add(
    "receiving_line",
    [...[{ id: `${day}-0`, receiving_id: day, position: 0, product_id: productId, read_text: "" }]].map(
      (row) => ({
        ...row,
        quantity_milli: quantity * 1000,
        units_per_pack: 1,
        unit_price_e4: price * 10_000,
      }),
    ),
  );
};

const payment = (id: string, amount: number, day: string): Row<"account_payment"> => ({
  ...{ id, customer_id: "c", amount_cents: amount * 100, payment_method: "cash" },
  ...{ created_at: `${day}T12:00:00.000Z`, day },
});

const sale = ([id, day, time, total]: [string, string, string, number]) => ({
  ...{ id, day, time, total },
  lines: [[ids.tape, 1, total, total / 2]] as [string, number, number, number][],
});

// Sales at the edges of the week, the month and the year.
const addSales = async (app: ReportsApp): Promise<void> => {
  for (const each of [
    sale(["sun", "2026-12-13", "23:30", 1000]),
    sale(["mon", "2026-12-14", "00:10", 2000]),
    sale(["nov", "2026-11-16", "11:00", 4000]),
    sale(["jan", "2026-01-01", "00:05", 8000]),
    sale(["old", "2025-12-31", "23:55", 16_000]),
  ])
    await addSale(app, each);
};

// RF-RE-03: paid this month, paid in November before and after the same point, unconfirmed; a category gone.
const addCosts = async (app: ReportsApp): Promise<void> => {
  await app.add("fixed_cost", [
    ...[
      cost(["rent", "Alquiler", 850_000, "2026-12-05"]),
      cost(["light", "Servicios", 10_000, "2026-12-16"]),
    ],
    ...[cost(["gone", "Viejo", 100, "2026-12-01"]), cost(["other", "Otros", 500, "2026-11-10"])],
    ...[cost(["late", "Impuestos", 2000, "2026-11-20"]), cost(["toConfirm", "Sueldos", 900_000, null])],
  ]);
  await app.add("supplier_invoice", [
    invoice("1", 100_000, "2026-12-03"),
    invoice("2", 50_000, null),
    invoice("3", 7000, "2026-11-02"),
  ]);
};

const addPurchases = async (app: ReportsApp): Promise<void> => {
  await receiving(app, "2026-12-10", [ids.cable, 2, 1000]);
  await receiving(app, "2026-11-30", [ids.wrench, 1, 500]);
};

const addPayments = async (app: ReportsApp): Promise<void> => {
  await app.add(
    "customer",
    [
      ...[
        {
          id: "c",
          name: "Plomería Ruiz",
          description: "",
          logo_hash: null,
          invoice_type: "B" as const,
          cuit: null,
        },
      ],
    ].map((row) => ({
      ...row,
      can_use_account: 1 as const,
      blocked_at: null,
      created_at: "2026-01-01T12:00:00.000Z",
    })),
  );
  await app.add("account_payment", [
    payment("p1", 30_000, "2026-12-16"),
    payment("p2", 5000, "2026-12-13"),
    payment("p3", 1000, "2026-01-20"),
  ]);
};

// Wednesday 16/12/2026 at 12:00.
export const withPeriods = async (): Promise<ReportsApp> => {
  const app = await reportsApp();
  await addSales(app);
  await addCosts(app);
  await addPurchases(app);
  await addPayments(app);
  return app;
};

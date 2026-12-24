// What Ventas del día leaves in the audit (RF-AU-05, RF-AU-10; ADR-0050 §1, §1.2 and §3): voiding and returning
// (the sale as target, the stock that came back as a count) and the paper sales, each with its before and after.
import { describe, expect, it } from "vitest";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import type { AuditEntryDetail } from "@modules/audit/shared/types";
import { addSale, ids, testSales, type SalesApp } from "./salesFixtures";

const withSale = async (): Promise<SalesApp> => {
  const app = await testSales();
  await addSale(app, {
    id: "s1",
    total: 20_100,
    lines: [
      [ids.silicone, 2, 4000],
      [ids.cable, 10, 1200],
    ],
  });
  return app;
};

const lastEntry = async (app: SalesApp): Promise<AuditEntryDetail> =>
  (await entriesOf(app.db)).at(-1) as AuditEntryDetail;

const sale = { kind: "sale", id: "s1", name: "Venta de $ 20.100" };

describe("the audit of voiding and returning", () => {
  it("RF-AU-05, S4 SRV-4: a void, that it had a reason, the sale and what went back to the stock", async () => {
    const app = await withSale();
    await app.post("void", { saleId: "s1", reason: "Lo devolvió Cliente Inventado, 11-5555-0000" });
    const entry = await lastEntry(app);
    expect(JSON.stringify(entry)).not.toMatch(/Inventado|5555/);
    expect(entry).toMatchObject({
      type: "sales.voided",
      outcome: "done",
      counts: { products: 2 },
      changes: [
        {
          table: "sale",
          key: { id: "s1" },
          kind: "update",
          fields: {
            voided_at: [null, "2026-12-16T15:00:00.000Z"],
            void_reason: { changed: true },
          },
        },
      ],
      targets: [sale],
    });
    expect(phraseOf(entry)).toBe("Anuló la venta de $ 20.100");
  });

  it("RF-AU-10: voiding one already voided is kept as not done, with its code", async () => {
    const app = await withSale();
    await app.post("void", { saleId: "s1", reason: "x" });
    expect((await app.post("void", { saleId: "s1", reason: "x" })).status).toBe(409);
    const entry = await lastEntry(app);
    expect(entry).toMatchObject({
      outcome: "rejected",
      outcomeCode: "sale_voided",
      changes: [],
      targets: [],
    });
    expect(phraseOf(entry)).toBe("Anuló una venta");
  });

  it("RF-AU-05, S4 SRV-4: a return, with what was given back, the sale named by its total and the products back", async () => {
    const app = await withSale();
    await app.post("return", {
      saleId: "s1",
      reason: "Vino fallado",
      lines: [{ lineId: "s1-1", quantity: 2.5 }],
    });
    const entry = await lastEntry(app);
    expect(entry).toMatchObject({
      type: "sales.returned",
      counts: { products: 1 },
      changes: [
        {
          table: "sale_return",
          kind: "insert",
          fields: { sale_id: [null, "s1"], reason: { changed: true }, amount_cents: [null, 301_500] },
        },
      ],
      targets: [sale],
    });
    expect(phraseOf(entry)).toBe("Devolvió productos de la venta de $ 20.100");
    expect(phraseOf({ ...entry, targets: [] })).toBe("Devolvió productos de una venta");
  });
});

describe("the audit of the paper sales", () => {
  const paper = {
    day: "2026-12-15",
    sales: [
      {
        lines: [
          { productId: ids.silicone, quantity: 2, price: 3500 },
          { productId: ids.cable, quantity: 2.5, price: 1000.5 },
        ],
        ...{ paymentMethod: "cash", invoiceType: "B", customerId: null },
      },
    ],
    reading: null,
  };

  it("RF-AU-05: each sale typed as written, and how many sales and products it took out of the stock", async () => {
    const app = await testSales();
    await app.post("paper", paper);
    const entry = await lastEntry(app);
    expect(entry).toMatchObject({
      type: "sales.paperSaved",
      counts: { sales: 1, products: 2 },
      changes: [
        { table: "sale", kind: "insert", fields: { is_paper: [null, 1], total_cents: [null, 950_125] } },
      ],
    });
    expect(phraseOf(entry)).toBe("Cargó 1 venta en papel");
    expect(phraseOf({ ...entry, counts: { sales: 3 } })).toBe("Cargó 3 ventas en papel");
  });

  it("RF-AU-10: a day out of reach is kept as not done", async () => {
    const app = await testSales();
    expect((await app.post("paper", { ...paper, day: "2026-01-01" })).status).toBe(400);
    const entry = await lastEntry(app);
    expect(entry).toMatchObject({ outcome: "rejected", outcomeCode: "paper_day_out_of_reach", changes: [] });
    expect(phraseOf(entry)).toBe("Cargó ventas en papel");
  });
});

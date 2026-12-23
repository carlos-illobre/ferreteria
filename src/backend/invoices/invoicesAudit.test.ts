// What Facturas leaves in the audit (RF-AU-05, RF-AU-10, RF-AU-14; ADR-0050 §1, §1.2 and §8): saving an invoice and
// marking it paid, named by its number, with its supplier as a target without its name.
import { describe, expect, it } from "vitest";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import type { AuditEntryDetail } from "@modules/audit/shared/types";
import { testInvoices, type InvoicesApp } from "./testInvoices";

const invoice = {
  supplier: "Bulonera Sur",
  number: "A 0003-00012345",
  total: 152300.5,
  dueDate: "2026-12-28",
  paidDate: null,
  reading: null,
};

const lastEntry = async (app: InvoicesApp): Promise<AuditEntryDetail> =>
  (await entriesOf(app.db)).at(-1) as AuditEntryDetail;

describe("the audit of Facturas", () => {
  it("RF-AU-05, RF-AU-14: an invoice saved, named by its number; its supplier without its name", async () => {
    const app = await testInvoices();
    const { id } = (await (await app.post("add", invoice)).json()) as { id: string };
    const entry = await lastEntry(app);
    const supplierId = app.supplierIds["Bulonera Sur"];
    expect(entry).toMatchObject({
      type: "invoices.added",
      group: "Facturas",
      changes: [
        {
          table: "supplier_invoice",
          kind: "insert",
          fields: {
            number: [null, invoice.number],
            total_cents: [null, 15_230_050],
            supplier_id: [null, supplierId],
          },
        },
      ],
      targets: [
        { kind: "invoice", id, name: "Factura A 0003-00012345" },
        { kind: "supplier", id: supplierId, name: null },
      ],
    });
    expect(JSON.stringify(entry)).not.toContain("Bulonera");
    expect(phraseOf(entry)).toBe("Cargó la factura A 0003-00012345");
  });

  it("RF-AU-10: a supplier not in the list is kept as not done", async () => {
    const app = await testInvoices();
    expect((await app.post("add", { ...invoice, supplier: "Otro" })).status).toBe(400);
    const entry = await lastEntry(app);
    expect(entry).toMatchObject({ outcome: "rejected", outcomeCode: "unknown_supplier", changes: [] });
    expect(phraseOf(entry)).toBe("Cargó una factura");
  });

  it("RF-AU-05, RF-AU-10: marking it paid, paid today; again, not done", async () => {
    const app = await testInvoices();
    const { id } = (await (await app.post("add", invoice)).json()) as { id: string };
    await app.post("markPaid", { invoiceId: id });
    const paid = await lastEntry(app);
    expect(paid).toMatchObject({
      type: "invoices.paid",
      changes: [{ table: "supplier_invoice", kind: "update", fields: { paid_day: [null, "2026-12-16"] } }],
    });
    expect(phraseOf(paid)).toBe("Marcó como pagada la factura A 0003-00012345");
    await app.post("markPaid", { invoiceId: id });
    const again = await lastEntry(app);
    expect(again).toMatchObject({ outcome: "rejected", outcomeCode: "invoice_already_paid" });
    expect(phraseOf(again)).toBe("Marcó como pagada una factura");
  });
});

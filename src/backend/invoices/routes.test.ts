// Facturas against the real server (CU-15, RF-CO-04): the screen, saving an invoice and marking it paid.
import { describe, expect, it } from "vitest";
import type { SupplierInvoice } from "@shared/invoices/types";
import { testInvoices } from "./testInvoices";

const invoice = {
  supplier: "Bulonera Sur",
  number: "A 0003-00012345",
  total: 152300.5,
  dueDate: "2026-12-28",
  paidDate: null,
  reading: null,
};

describe("the screen", () => {
  it("CU-15: no invoices yet; the suppliers by name, today and the month's AI spending", async () => {
    expect(await (await testInvoices()).screen()).toEqual({
      invoices: [],
      suppliers: ["Bulonera Sur", "Ferrosur", "Pinturas del Oeste"],
      today: "2026-12-16",
      spend: "ok",
    });
  });

  it("RF-CO-04: unpaid first by due day, then the paid ones, latest payment first", async () => {
    const app = await testInvoices();
    const add = (number: string, dueDate: string, paidDate: string | null = null): Promise<Response> =>
      app.post("add", { ...invoice, number, dueDate, paidDate });
    await add("1", "2026-12-20", "2026-12-02");
    await add("2", "2026-12-30");
    await add("3", "2026-12-10", "2026-12-12");
    await add("4", "2026-12-14");
    const { invoices } = await app.screen();
    expect(invoices.map(({ number }) => number)).toEqual(["4", "2", "3", "1"]);
  });

  it("CU-13 → CU-15: one that came with the goods says its delivery note and the day it was received", async () => {
    const app = await testInvoices();
    const supplierId = app.supplierIds["Ferrosur"] ?? "";
    await app.db
      .insertInto("receiving")
      .values({
        ...{ id: "r1", supplier_id: supplierId, order_id: null, number: "R 0001-00000077" },
        ...{ note_day: "2026-12-15", created_at: "2026-12-15T13:00:00.000Z", day: "2026-12-15" },
      })
      .execute();
    await app.db
      .insertInto("supplier_invoice")
      .values({
        ...{ id: "i1", supplier_id: supplierId, number: "A 0001-00000088", total_cents: 4_500_050 },
        ...{ due_day: "2027-01-14", paid_day: null, receiving_id: "r1" },
        ...{ created_at: "2026-12-15T13:00:00.000Z", day: "2026-12-15" },
      })
      .execute();
    expect((await app.screen()).invoices).toEqual([
      {
        ...{ id: "i1", supplier: "Ferrosur", number: "A 0001-00000088", total: 45000.5 },
        ...{
          dueDate: "2027-01-14",
          paidDate: null,
          deliveryNote: "R 0001-00000077",
          receivedDate: "2026-12-15",
        },
      },
    ]);
  });
});

describe("saving an invoice", () => {
  it("RF-CO-04: to be paid by its due day, in pesos; the screen lists it", async () => {
    const app = await testInvoices();
    const saved = (await (
      await app.post("add", { ...invoice, number: " A 0003-00012345 " })
    ).json()) as SupplierInvoice;
    expect(saved).toEqual({
      ...{ id: expect.any(String), supplier: "Bulonera Sur", number: "A 0003-00012345", total: 152300.5 },
      ...{ dueDate: "2026-12-28", paidDate: null, deliveryNote: null, receivedDate: null },
    });
    expect((await app.screen()).invoices).toEqual([saved]);
    expect(await app.db.selectFrom("supplier_invoice").select(["total_cents", "day"]).execute()).toEqual([
      { total_cents: 15_230_050, day: "2026-12-16" },
    ]);
  });

  it("RF-CO-04: already paid, with the day it was paid", async () => {
    const app = await testInvoices();
    await app.post("add", { ...invoice, paidDate: "2026-12-15" });
    expect((await app.screen()).invoices).toMatchObject([{ paidDate: "2026-12-15" }]);
  });

  it.each([
    ["a supplier not in the list", { supplier: "Otro" }],
    ["no number", { number: "  " }],
    ["a total of 0", { total: 0 }],
    ["a due day that is not a date", { dueDate: "28/12" }],
    ["a reading that is not one", { reading: { readingId: "r1", isCorrected: false } }],
  ])("RF-CO-04: %s is refused with 400", async (_, change) => {
    const app = await testInvoices();
    expect((await app.post("add", { ...invoice, ...change })).status).toBe(400);
    expect((await app.screen()).invoices).toEqual([]);
  });

  it("ADR-0028 §6: sent again with the same Idempotency-Key, it is saved once", async () => {
    const app = await testInvoices();
    await app.post("add", invoice, "add-once");
    await app.post("add", invoice, "add-once");
    expect((await app.screen()).invoices).toHaveLength(1);
  });
});

describe("marking an invoice paid", () => {
  const added = async (): Promise<{ app: Awaited<ReturnType<typeof testInvoices>>; id: string }> => {
    const app = await testInvoices();
    const { id } = (await (await app.post("add", invoice)).json()) as SupplierInvoice;
    return { app, id };
  };

  it("RF-CO-04: it is paid today", async () => {
    const { app, id } = await added();
    expect(await (await app.post("markPaid", { invoiceId: id })).json()).toEqual({
      invoiceId: id,
      paidDate: "2026-12-16",
    });
    expect((await app.screen()).invoices).toMatchObject([{ id, paidDate: "2026-12-16" }]);
  });

  it("ADR-0022 §5: one already paid is not paid again (409); an unknown one is 404", async () => {
    const { app, id } = await added();
    await app.post("markPaid", { invoiceId: id });
    app.setNow("2026-12-17T15:00:00.000Z");
    const again = await app.post("markPaid", { invoiceId: id });
    expect([again.status, ((await again.json()) as { code: string }).code]).toEqual([
      409,
      "invoice_already_paid",
    ]);
    expect((await app.screen()).invoices).toMatchObject([{ paidDate: "2026-12-16" }]);
    expect((await app.post("markPaid", { invoiceId: "nadie" })).status).toBe(404);
  });

  it("RF-CO-04: without the invoice it is refused with 400", async () => {
    expect((await (await testInvoices()).post("markPaid", { invoiceId: "" })).status).toBe(400);
  });

  it("ADR-0028 §6: sent again with the same Idempotency-Key, it answers the same", async () => {
    const { app, id } = await added();
    const first = await (await app.post("markPaid", { invoiceId: id }, "pay-once")).json();
    expect(await (await app.post("markPaid", { invoiceId: id }, "pay-once")).json()).toEqual(first);
  });
});

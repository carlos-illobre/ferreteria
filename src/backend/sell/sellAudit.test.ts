// What a charge leaves in the audit (RF-AU-05, RF-AU-10; ADR-0050 §1, §1.2 and §3): one entry with the sale as it
// was written, the sale and its customer as targets (the customer without its name, RF-AU-14), the products whose
// stock moved, and a charge a rule refuses kept as not done.
import { afterEach, describe, expect, it, vi } from "vitest";
import { monday, tuesday } from "@backend/app/cashAloneFixtures";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import type { AuditEntrySummary } from "@modules/audit/shared/types";
import { leftOpen, saleIdOf } from "./cashShopFixtures";
import { addCustomers, customerIds, ids, line, sale } from "./sellFixtures";

afterEach(() => vi.restoreAllMocks());

describe("the audit of a charge", () => {
  it("RF-AU-05: the sale written, the sale and its customer as targets, and the products whose stock moved", async () => {
    const app = await seededApp();
    await addCustomers(app);
    const body = sale([line(ids.wrench, { quantity: 2 }), line(ids.cable)], {
      paymentMethod: "account",
      customerId: customerIds.account,
    });
    const { saleId } = (await (await app.request("/api/sell/charge", postJson(body))).json()) as {
      saleId: string;
    };
    const [entry] = await entriesOf(app.db);
    expect(entry).toMatchObject({
      type: "sell.charged",
      group: "Vender",
      outcome: "done",
      counts: { products: 2 },
      // RF-VE-13: and the cash register it opened.
      changes: [
        { table: "cash_register", key: { day: "2026-12-16" }, kind: "insert" },
        {
          table: "sale",
          key: { id: saleId },
          kind: "insert",
          fields: { payment_method: [null, "account"], customer_id: [null, customerIds.account] },
        },
      ],
      targets: expect.arrayContaining([
        { kind: "sale", id: saleId, name: expect.stringMatching(/^Venta de \$ /) },
        { kind: "customer", id: customerIds.account, name: null },
      ]),
      where: { route: "POST /api/sell/charge" },
    });
    expect(phraseOf(entry as AuditEntrySummary)).toMatch(/^Cobró la venta de \$ /);
  });

  it("RF-AU-10: a charge a rule refuses (on account, a customer who cannot use it) is kept as not done", async () => {
    const app = await seededApp();
    await addCustomers(app);
    const body = sale([line(ids.wrench)], { paymentMethod: "account", customerId: customerIds.plain });
    expect((await app.request("/api/sell/charge", postJson(body))).status).toBe(409);
    const [entry] = await entriesOf(app.db);
    expect(entry).toMatchObject({
      type: "sell.charged",
      outcome: "rejected",
      outcomeCode: "account_not_allowed",
      changes: [],
      targets: [],
    });
    expect(phraseOf(entry as AuditEntrySummary)).toBe("Cobró una venta");
  });

  it("RF-AU-03: checking the prices before charging writes nothing, so it is no action", async () => {
    const app = await seededApp();
    await app.request("/api/sell/checkPrices", postJson({ lines: [line(ids.wrench)] }));
    expect(await entriesOf(app.db)).toEqual([]);
  });

  it("RF-AU-05: Actividad keeps, in the sale, when it was really done", async () => {
    const { app, at, sell } = await leftOpen();
    at(tuesday, "09:12");
    const saleId = await saleIdOf(await sell(2000));
    const entry = (await entriesOf(app.db)).at(-1);
    expect(entry).toMatchObject({ type: "sell.charged", at: "2026-12-22T12:12:00.000Z" });
    expect(entry?.changes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          ...{ table: "cash_register", key: { day: monday }, kind: "update" },
          fields: expect.objectContaining({
            auto_closed_at: [null, "2026-12-21T21:42:00.000Z"],
            auto_written_at: [null, "2026-12-22T12:12:00.000Z"],
            auto_closing_sale_id: [null, saleId],
          }),
        }),
        expect.objectContaining({ table: "cash_register", key: { day: tuesday }, kind: "insert" }),
      ]),
    );
  });
});

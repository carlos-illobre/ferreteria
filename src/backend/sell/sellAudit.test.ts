// What a charge leaves in the audit (RF-AU-05, RF-AU-10; ADR-0050 §1, §1.2 and §3): one entry with the sale as it
// was written, the sale and its customer as targets (the customer without its name, RF-AU-14), the products whose
// stock moved, and a charge a rule refuses kept as not done.
import { describe, expect, it } from "vitest";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import type { AuditEntrySummary } from "@modules/audit/shared/types";
import { addCustomers, customerIds, ids, line, sale } from "./sellFixtures";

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
      changes: [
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
});

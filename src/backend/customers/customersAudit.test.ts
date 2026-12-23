// What Clientes leaves in the audit (RF-AU-05, RF-AU-10, RF-AU-14; ADR-0050 §1, §1.2 and §8): adding, changing,
// blocking, taking away a customer and a payment to its account. The customer's name, description, CUIT and logo
// are personal: only that they changed, never their value, and the target keeps no name.
import { describe, expect, it } from "vitest";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import type { TestApp } from "@backend/app/testApp";
import type { AuditEntryDetail } from "@modules/audit/shared/types";
import { customerIds, customersApp, fields, post } from "./customersFixtures";

const changed = { changed: true };

const added = async (): Promise<{ app: TestApp; id: string }> => {
  const app = await customersApp();
  const { id } = (await (await post(app, "add", fields)).json()) as { id: string };
  return { app, id };
};

const lastEntry = async (app: TestApp): Promise<AuditEntryDetail> =>
  (await entriesOf(app.db)).at(-1) as AuditEntryDetail;

describe("the audit of a customer", () => {
  it("RF-AU-14: adding one keeps what is not personal and only that the personal fields are set", async () => {
    const { app, id } = await added();
    const entry = await lastEntry(app);
    expect(entry).toMatchObject({
      type: "customers.added",
      group: "Clientes",
      changes: [
        {
          table: "customer",
          key: { id },
          kind: "insert",
          fields: {
            name: changed,
            description: changed,
            invoice_type: [null, "B"],
            can_use_account: [null, 1],
          },
        },
      ],
      targets: [{ kind: "customer", id, name: null }],
    });
    expect(JSON.stringify(entry)).not.toContain(fields.name);
    expect(phraseOf(entry)).toBe("Agregó un cliente");
  });

  it("RF-AU-14: a change says which field changed, without its value, and the target keeps no name", async () => {
    const { app, id } = await added();
    await post(app, "save", { ...fields, customerId: id, name: "Vidriería del Norte", canUseAccount: false });
    const entry = await lastEntry(app);
    expect(entry).toMatchObject({
      type: "customers.changed",
      changes: [{ table: "customer", kind: "update", fields: { name: changed, can_use_account: [1, 0] } }],
      targets: [{ kind: "customer", id, name: null }],
    });
    expect(Object.keys(entry.changes[0]?.fields ?? {})).toEqual(["name", "can_use_account"]);
    expect(JSON.stringify(entry)).not.toContain("Vidriería");
    expect(phraseOf(entry)).toBe("Cambió los datos de un cliente");
  });

  it("RF-AU-05: blocking and unblocking, each its own type", async () => {
    const { app, id } = await added();
    await post(app, "block", { customerId: id, isBlocked: true });
    const blocked = await lastEntry(app);
    expect(blocked).toMatchObject({
      type: "customers.blocked",
      changes: [
        { table: "customer", kind: "update", fields: { blocked_at: [null, "2026-12-16T15:00:00.000Z"] } },
      ],
    });
    expect(phraseOf(blocked)).toBe("Bloqueó la cuenta corriente de un cliente");
    await post(app, "block", { customerId: id, isBlocked: false });
    const unblocked = await lastEntry(app);
    expect(unblocked).toMatchObject({
      type: "customers.unblocked",
      changes: [{ fields: { blocked_at: ["2026-12-16T15:00:00.000Z", null] } }],
    });
    expect(phraseOf(unblocked)).toBe("Desbloqueó la cuenta corriente de un cliente");
  });

  it("RF-AU-05: «Deshacer» of a new customer deletes it, with what was deleted", async () => {
    const { app, id } = await added();
    await post(app, "remove", { customerId: id });
    const entry = await lastEntry(app);
    expect(entry).toMatchObject({
      type: "customers.removed",
      changes: [{ table: "customer", key: { id }, kind: "delete", fields: { name: changed } }],
      targets: [{ kind: "customer", id, name: null }],
    });
    expect(phraseOf(entry)).toBe("Borró un cliente recién agregado");
  });
});

describe("the audit of a payment to an account", () => {
  it("RF-AU-05: the payment, with the customer as target", async () => {
    const app = await customersApp();
    await post(app, "charge", { customerId: customerIds.ruiz, amount: 10_000, method: "transfer" });
    const entry = await lastEntry(app);
    expect(entry).toMatchObject({
      type: "customers.charged",
      changes: [{ table: "account_payment", kind: "insert", fields: { amount_cents: [null, 1_000_000] } }],
      targets: [{ kind: "customer", id: customerIds.ruiz, name: null }],
    });
    expect(phraseOf(entry)).toBe("Cobró un pago de la cuenta corriente de un cliente");
  });

  it("RF-AU-10: charging one who owes nothing is kept as not done", async () => {
    const { app, id } = await added();
    expect((await post(app, "charge", { customerId: id, amount: 1, method: "cash" })).status).toBe(409);
    expect(await lastEntry(app)).toMatchObject({
      outcome: "rejected",
      outcomeCode: "nothing_owed",
      changes: [],
    });
  });
});

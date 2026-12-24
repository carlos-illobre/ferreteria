// What Pedidos leaves in the audit (RF-AU-05, RF-AU-10; ADR-0050 §1, §1.2 and §3): each action on an order with the
// order and its supplier (only by id, RF-AU-14), its fields and lines before and after; a cancellation and a draft
// taken away in red; an order that cannot be sent, not done.
import { describe, expect, it } from "vitest";
import { shownEntries, type ShownEntry } from "@backend/app/shownEntryFixtures";
import { postJson } from "@backend/app/postJson";
import type { TestApp } from "@backend/app/testApp";
import { auditTypeCatalog } from "@shared/audit/auditTypeCatalog";
import { erpaDraft, ids, ordersApp, postNew, postSend, postStatus, suppliers } from "./orderFixtures";

const targetsOf = async ({ db }: TestApp, code: string): Promise<object[]> => {
  const { id } = await db
    .selectFrom("purchase_order")
    .select("id")
    .where("number", "=", Number(code.slice(2)))
    .executeTakeFirstOrThrow();
  return [
    { kind: "order", id, name: code },
    { kind: "supplier", id: suppliers.erpa, name: null },
  ];
};

const last = async (app: TestApp): Promise<ShownEntry> => (await shownEntries(app.db)).at(-1) as ShownEntry;

describe("Pedidos in the audit", () => {
  it("RF-AU-05: an order started and put together: the new order, then its discount, day and lines", async () => {
    const app = await ordersApp();
    const { id } = await erpaDraft(app);
    const targets = await targetsOf(app, id);
    const [started, saved] = await shownEntries(app.db);
    expect(started).toMatchObject({
      type: "orders.started",
      text: `Empezó el pedido ${id}`,
      group: "Pedidos",
      changes: [{ table: "purchase_order", kind: "insert", fields: { status: [null, "draft"] } }],
      targets,
    });
    expect(saved).toMatchObject({
      type: "orders.draftSaved",
      text: `Cambió el pedido ${id}`,
      changes: [
        { table: "purchase_order", kind: "update", fields: { discount_e2: [0, 1000] } },
        { table: "purchase_order_line", kind: "insert" },
        { table: "purchase_order_line", kind: "insert" },
      ],
      targets,
    });
    // The lines of one insert come in no fixed order.
    const lines = saved?.changes
      .slice(1)
      .map(({ fields }) => [fields["product_id"], fields["quantity_milli"]]);
    expect(lines?.sort()).toEqual([
      [
        [null, ids.wrench],
        [null, 6000],
      ],
      [
        [null, ids.superglue],
        [null, 12_000],
      ],
    ]);
  });

  it("RF-AU-05, RF-LP-15: a product added from Productos names the order, though only its lines changed", async () => {
    const app = await ordersApp();
    const { id } = await erpaDraft(app);
    await app.request("/api/orders/add", postJson({ productId: ids.wrench }));
    expect(await last(app)).toMatchObject({
      type: "orders.productAdded",
      text: `Sumó un producto al pedido ${id}`,
      targets: await targetsOf(app, id),
    });
    // S4 SRV-11: only the line it changed, not the draft's others.
    expect((await last(app)).changes.map(({ kind }) => kind)).toEqual(["update"]);
  });

  it("RF-AU-05, RF-CO-01, RF-CO-06: sent, cancelled in red, and its «Deshacer» back", async () => {
    const app = await ordersApp();
    const { id } = await erpaDraft(app);
    await postSend(app, id);
    expect(await last(app)).toMatchObject({
      type: "orders.sent",
      text: `Marcó como enviado el pedido ${id}`,
      changes: [
        { table: "purchase_order", fields: { status: ["draft", "sent"], sent_day: [null, "2026-12-16"] } },
        { table: "purchase_order", fields: { sent_line_count: [null, 2] } },
      ],
    });
    await postStatus(app, { orderId: id, from: "sent", to: "cancelled" });
    expect(await last(app)).toMatchObject({ type: "orders.cancelled", text: `Canceló el pedido ${id}` });
    expect(auditTypeCatalog.get("orders.cancelled")?.tone).toBe("destructive");
    await postStatus(app, { orderId: id, from: "cancelled", to: "sent" });
    expect(await last(app)).toMatchObject({
      type: "orders.statusChanged",
      text: `Cambió el estado del pedido ${id}`,
      changes: [{ fields: { status: ["cancelled", "sent"] } }],
    });
  });

  it("RF-AU-05: a draft just started taken away («Deshacer») keeps what it was", async () => {
    const app = await ordersApp();
    const { id } = await postNew(app, "ERPA");
    const targets = await targetsOf(app, id);
    await app.request("/api/orders/delete", postJson({ orderId: id }));
    expect(await last(app)).toMatchObject({
      type: "orders.deleted",
      text: `Borró el pedido recién empezado ${id}`,
      changes: [{ table: "purchase_order", kind: "delete", fields: { status: ["draft", null] } }],
      targets,
    });
  });

  it("RF-AU-10: an empty draft is not sent, with its code and nothing changed", async () => {
    const app = await ordersApp();
    const { id } = await postNew(app, "ERPA");
    expect((await postSend(app, id)).status).toBe(409);
    expect(await last(app)).toMatchObject({
      type: "orders.sent",
      outcome: "rejected",
      outcomeCode: "order_empty",
      changes: [],
    });
  });
});

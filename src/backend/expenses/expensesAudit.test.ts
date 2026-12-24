// What Costos fijos leaves in the audit (RF-AU-05, RF-AU-10; ADR-0050 §1, §1.2 and §3): saving a cost and confirming
// a recurring one, with the cost only by its id; reading a receipt's photo is no action (RF-AU-03).
import { describe, expect, it } from "vitest";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import { postJson } from "@backend/app/postJson";
import { testApp, type TestApp } from "@backend/app/testApp";
import { dailyTask } from "@backend/daily/fixedCosts";
import type { AuditEntryDetail } from "@modules/audit/shared/types";

const cost = {
  category: "Servicios",
  name: "Luz",
  paidOn: "2026-12-07",
  amount: 86400.25,
  isRecurring: false,
  receiptName: null,
  reading: null,
};

const post = (app: TestApp, path: string, body: unknown): Promise<Response> =>
  app.request(`/api/expenses/${path}`, postJson(body));

const lastEntry = async (app: TestApp): Promise<AuditEntryDetail> =>
  (await entriesOf(app.db)).at(-1) as AuditEntryDetail;

describe("the audit of Costos fijos", () => {
  it("RF-AU-05: a cost saved, S4 SRV-4: without its name, which may be of whoever is paid", async () => {
    const app = await testApp();
    const { id } = (await (await post(app, "add", cost)).json()) as { id: string };
    const entry = await lastEntry(app);
    expect(entry).toMatchObject({
      type: "expenses.added",
      group: "Costos fijos",
      changes: [
        {
          table: "fixed_cost",
          key: { id },
          kind: "insert",
          fields: {
            name: { changed: true },
            amount_cents: [null, 8_640_025],
            paid_day: [null, "2026-12-07"],
          },
        },
      ],
      targets: [{ kind: "fixedCost", id, name: null }],
    });
    expect(phraseOf(entry)).toBe("Cargó un costo fijo");
  });

  it("RF-AU-10: a category that is not one of Administración's is kept as not done", async () => {
    const app = await testApp();
    expect((await post(app, "add", { ...cost, category: "Viajes" })).status).toBe(400);
    const entry = await lastEntry(app);
    expect(entry).toMatchObject({ outcome: "rejected", outcomeCode: "unknown_category", targets: [] });
    expect(phraseOf(entry)).toBe("Cargó un costo fijo");
  });

  it("RF-AU-05, RF-AU-02: the daily task's recurring cost writes nothing; confirming it does, paid today", async () => {
    const app = await testApp();
    await post(app, "add", { ...cost, name: "Agua", paidOn: "2026-11-20", isRecurring: true });
    await dailyTask({
      db: app.db,
      filesDir: app.filesDir,
      clock: () => new Date("2026-12-16T15:00:00.000Z"),
    });
    expect(await entriesOf(app.db)).toHaveLength(1);
    const { id } = await app.db
      .selectFrom("fixed_cost")
      .select("id")
      .where("paid_day", "is", null)
      .executeTakeFirstOrThrow();
    await post(app, "confirm", { costId: id });
    const entry = await lastEntry(app);
    expect(entry).toMatchObject({
      type: "expenses.confirmed",
      changes: [
        { table: "fixed_cost", key: { id }, kind: "update", fields: { paid_day: [null, "2026-12-16"] } },
      ],
      targets: [{ kind: "fixedCost", id, name: null }],
    });
    expect(phraseOf(entry)).toBe("Confirmó el pago de un costo fijo");
    await post(app, "confirm", { costId: id });
    const again = await lastEntry(app);
    expect(again).toMatchObject({ outcome: "rejected", outcomeCode: "cost_already_confirmed", changes: [] });
    expect(phraseOf(again)).toBe("Confirmó el pago de un costo fijo");
  });
});

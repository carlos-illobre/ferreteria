// CU-25, RF-SC-16 (ADR-0060 §5): «Registrar igual» and «No registrar» on a sale that waited for a review, against the real
// server.
import { describe, expect, it } from "vitest";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import { offlineDevice, operationId } from "@backend/app/offlineDeviceFixtures";
import { holdOnly } from "@backend/app/permissionFixtures";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import type { AuditEntrySummary } from "@modules/audit/shared/types";
import type { ProductStatus } from "@shared/catalog/types";
import type { AnomaliesData } from "@shared/anomalies/types";
import { ids } from "./anomaliesFixtures";

const line = { productId: ids.wrench, quantity: 2, markup: null, manualPrice: 1000, supplierDiscount: null };
const sale = {
  ...{ lines: [{ ...line, unitPrice: 1000 }], paymentMethod: "mp", invoiceType: "B", customerId: null },
  ...{ surcharge: 0, total: 2000, isOffline: true },
};
const doneAt = "2026-12-16T15:00:00.000Z";

const setStatus = ({ db }: TestApp, status: ProductStatus) =>
  db.updateTable("product").set({ status }).where("id", "=", ids.wrench).execute();

// A sale of a product that is not for sale any more, two hours later.
const waiting = async (data: object = sale) => {
  const app = await seededApp();
  await setStatus(app, "notForSale");
  const device = await offlineDevice(app);
  app.setNow("2026-12-16T17:00:00.000Z");
  await device.send(device.seal({ data }));
  const shown = async () =>
    ((await (await app.request("/api/anomalies/anomalies?kind=offline")).json()) as AnomaliesData).anomalies;
  const id = (await shown())[0]?.id as string;
  // With the reasons in sight now, unless the test says others.
  const decide = async (way: "main" | "other", comment = "", seen?: string[]) => {
    const body = { id, way, comment, seen: seen ?? (await shown())[0]?.seen };
    return app.request("/api/anomalies/resolve", postJson(body));
  };
  const sold = () => app.db.selectFrom("sale").select(["id", "sold_at", "total_cents"]).execute();
  return { app, shown, decide, sold };
};

describe("a sale that waits for a review", () => {
  it("RF-SC-16: shows what it was", async () => {
    const { shown } = await waiting();
    expect(await shown()).toMatchObject([
      {
        what: "1 producto · $ 2.000 · Mercado Pago",
        detail: {
          facts: [
            ["Hecha", "Hoy, 12:00"],
            ["Llegó", "Hoy, 14:00"],
            [expect.any(String), "2 un. · $ 2.000"],
          ],
        },
      },
    ]);
  });

  it("RF-SC-16, RF-SC-18: «Registrar igual»: on its day and time, once, and it is reviewed", async () => {
    const { shown, decide, sold } = await waiting();
    expect((await decide("main")).status).toBe(200);
    expect((await decide("main")).status).toBe(409);
    expect(await sold()).toEqual([{ id: operationId, sold_at: doneAt, total_cents: 200_000 }]);
    expect((await shown())[0]?.review).toMatchObject({ comment: "Registrar igual" });
  });

  it("two people at once: one decides", async () => {
    const { decide, sold } = await waiting();
    const answers = await Promise.all([decide("main"), decide("other")]);
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 409]);
    expect((await sold()).length).toBe(answers[0]?.status === 200 ? 1 : 0);
  });

  it("«No registrar» leaves it out", async () => {
    const { shown, decide, sold } = await waiting();
    expect((await decide("other", "Ya estaba en papel")).status).toBe(200);
    expect(await sold()).toEqual([]);
    expect((await shown())[0]?.review).toMatchObject({ comment: "Ya estaba en papel" });
  });

  it("RF-SC-16: with another reason nobody saw, it stays, with both; accepted together, it goes in", async () => {
    const { app, shown, decide, sold } = await waiting();
    await app.db.deleteFrom("role_permission").where("permission", "=", "sell.charge").execute();
    const stopped = await decide("main");
    expect([stopped.status, await stopped.json()]).toMatchObject([409, { code: "sale_still_stopped" }]);
    expect(await sold()).toEqual([]);
    const [now] = await shown();
    expect(now).toMatchObject({ review: null, fix: "Registrar igual" });
    expect(JSON.stringify(now?.detail)).toMatch(/a la venta.*permiso «Vender»|permiso «Vender».*a la venta/);
    expect((await decide("main")).status).toBe(200);
    expect(await sold()).toHaveLength(1);
  });

  it("RF-SC-16: one that is no sale is only marked reviewed, with a comment, and nothing waits any more", async () => {
    const { app, decide, sold } = await waiting({ lines: [] });
    expect((await decide("main")).status).toBe(400);
    expect((await decide("main", "Nadie sabe qué era")).status).toBe(200);
    expect(await sold()).toEqual([]);
    const reviews = await app.db.selectFrom("offline_review").select("decision").execute();
    expect(reviews).toEqual([{ decision: "discarded" }]);
  });

  it("with data of another version it is only marked reviewed", async () => {
    const { app, decide } = await waiting();
    await app.db.updateTable("anomaly").set({ data: "{}" }).execute();
    expect((await decide("main", "Listo")).status).toBe(200);
  });

  it("RV-5: deciding on reasons that are not the ones there are now does nothing", async () => {
    const { decide, sold, shown } = await waiting();
    for (const seen of [[], ["no_permission"]]) expect((await decide("main", "", seen)).status).toBe(409);
    expect(await sold()).toEqual([]);
    expect((await shown())[0]).toMatchObject({ review: null, seen: ["not_for_sale"] });
  });

  it("RV-6: one that can only be marked is left out whichever way is asked", async () => {
    const { app, decide } = await waiting({ lines: [] });
    expect((await decide("other")).status).toBe(200);
    const reviews = await app.db.selectFrom("offline_review").select("decision").execute();
    expect(reviews).toEqual([{ decision: "discarded" }]);
  });

  it("already decided, its anomaly still open: nothing is done twice", async () => {
    const { app, decide, sold } = await waiting();
    await app.db.updateTable("offline_review").set({ decided_at: doneAt, decision: "discarded" }).execute();
    expect((await decide("main")).status).toBe(409);
    expect(await sold()).toEqual([]);
  });
});

describe("who decides", () => {
  it.each([
    { way: "main", type: "anomalies.saleRecorded", phrase: /^Registró una venta hecha sin/, at: doneAt },
    { way: "other", type: "anomalies.saleLeftOut", phrase: /^Dejó sin registrar/, at: null },
  ] as const)(
    "RF-SC-19: Actividad names who decided and who made it ($type)",
    async ({ way, type, phrase, at }) => {
      const { app, decide } = await waiting();
      const person = {
        kind: "person",
        id: app.userId,
        name: way === "main" ? "Usuario de prueba" : "user@example.com",
      };
      if (way === "main") await app.db.updateTable("authorized_user").set({ name: person.name }).execute();
      await decide(way);
      const entry = (await entriesOf(app.db)).at(-1) as AuditEntrySummary;
      expect(entry).toMatchObject({ type, where: { deviceAt: at } });
      expect(entry.targets).toContainEqual(person);
      const what = { kind: "offlineSale", name: "1 producto · $ 2.000 · Mercado Pago" };
      expect(entry.targets).toContainEqual(expect.objectContaining(what));
      expect(phraseOf(entry)).toMatch(phrase);
    },
  );

  it("RF-AN-04: only whoever may resolve anomalies", async () => {
    const { app, decide, sold } = await waiting();
    await holdOnly(app, ["anomalies.view", "sell.charge"]);
    expect((await decide("main")).status).toBe(403);
    expect(await sold()).toEqual([]);
  });
});

// GET /api/anomalies/anomalies against the real server (CU-03, RF-AN-01, RF-AN-02): the order of the list, who and
// when, and how a reviewed or closed one says it. Each type's look: <group>Looks.test.ts.
import { describe, expect, it } from "vitest";
import { seededApp } from "@backend/app/seededApp";
import { addAnomaly, addStoredAnomaly } from "./anomaliesFixtures";
import { shownAnomalies } from "@backend/app/shownAnomalies";

const cash = { day: "2026-12-16", expectedCents: 100000, countedCents: 98000 };

describe("the list", () => {
  it("CU-03: open ones first, newest first; who and when; a daily task's says Ferrebress", async () => {
    const app = await seededApp();
    const old = await addAnomaly(app, {
      type: "cashDifference",
      subject: "Vieja",
      data: cash,
      at: "2026-12-07T13:00:00.000Z",
    });
    await addStoredAnomaly(app, {
      type: "lateOrder",
      subject: "P-0045",
      data: null,
      isByUser: false,
      at: "2026-12-15T21:25:00.000Z",
    });
    const reviewed = await addAnomaly(app, {
      type: "cashDifference",
      subject: "Revisada",
      data: cash,
      at: "2026-12-16T14:00:00.000Z",
    });
    await app.request("/api/anomalies/resolve", {
      method: "POST",
      body: JSON.stringify({ id: reviewed, way: "main", comment: "Quedó anotada" }),
      headers: { "Content-Type": "application/json" },
    });
    const anomalies = await shownAnomalies(app);
    expect(anomalies.map(({ what, when, daysAgo, who }) => [what, when, daysAgo, who])).toEqual([
      ["P-0045", "Ayer, 18:25", 1, "Ferrebress"],
      ["Vieja", "07/12, 10:00", 9, "user@example.com"],
      ["Revisada", "Hoy, 11:00", 0, "user@example.com"],
    ]);
    expect(anomalies.map(({ review }) => review)).toEqual([
      null,
      null,
      { label: "Revisada hoy", comment: "Quedó anotada" },
    ]);
    expect(anomalies[1]?.id).toBe(old);
  });

  it("RF-AN-02: a reviewed one says when: yesterday, a weekday within the week, the date before", async () => {
    const app = await seededApp();
    const id = await addAnomaly(app, { type: "cashDifference", subject: "Venta", data: cash });
    const label = async (at: string) => {
      await app.db
        .updateTable("anomaly")
        .set({ reviewed_at: at, review_comment: null })
        .where("id", "=", id)
        .execute();
      return (await shownAnomalies(app))[0]?.review;
    };
    expect(await label("2026-12-15T15:00:00.000Z")).toEqual({ label: "Revisada ayer", comment: "" });
    expect(await label("2026-12-14T15:00:00.000Z")).toMatchObject({ label: "Revisada el lunes" });
    expect(await label("2026-12-02T15:00:00.000Z")).toMatchObject({ label: "Revisada el 02/12" });
  });

  it("RF-CO-06: a late order received or cancelled closed by itself", async () => {
    const app = await seededApp();
    await addStoredAnomaly(app, { type: "lateOrder", subject: "P-0045", data: null });
    await app.db.updateTable("anomaly").set({ closed_at: "2026-12-15T12:00:00.000Z" }).execute();
    expect((await shownAnomalies(app))[0]?.review).toEqual({
      label: "Se cerró sola",
      comment: "El pedido se recibió o se canceló el 15/12.",
    });
  });

  it("CU-03: one closed by itself without its own words says the day", async () => {
    const app = await seededApp();
    const data = { orderCode: "P-0045", productId: "product-1", ordered: 6, received: 5 };
    await addAnomaly(app, { type: "receivingDifference", subject: "Remito", data });
    await app.db.updateTable("anomaly").set({ closed_at: "2026-12-15T12:00:00.000Z" }).execute();
    expect((await shownAnomalies(app))[0]?.review).toEqual({
      label: "Se cerró sola",
      comment: "Se resolvió sola el 15/12.",
    });
  });

  it("CU-03: one stored without data still shows", async () => {
    const app = await seededApp();
    await addAnomaly(app, { type: "cashDifference", subject: "Venta", data: cash });
    await app.db.updateTable("anomaly").set({ data: null }).execute();
    expect((await shownAnomalies(app))[0]).toMatchObject({
      title: "Diferencia en el cierre de caja",
      detail: null,
    });
  });

  it("RF-AN-01: without anomalies the list is empty", async () => {
    expect(await shownAnomalies(await seededApp())).toEqual([]);
  });
});

describe("how many are open (GET /api/anomalies/open)", () => {
  it("RF-AN-01: the menu's badge counts the ones neither reviewed nor closed", async () => {
    const app = await seededApp();
    const open = async (): Promise<unknown> => (await app.request("/api/anomalies/open")).json();
    expect(await open()).toEqual({ open: 0 });
    await addAnomaly(app, { type: "cashDifference", subject: "Abierta", data: cash });
    const reviewed = await addAnomaly(app, { type: "cashDifference", subject: "Revisada", data: cash });
    await addStoredAnomaly(app, { type: "lateOrder", subject: "P-0045", data: null });
    await app.db
      .updateTable("anomaly")
      .set({ reviewed_at: "2026-12-16T12:00:00.000Z" })
      .where("id", "=", reviewed)
      .execute();
    await app.db
      .updateTable("anomaly")
      .set({ closed_at: "2026-12-16T12:00:00.000Z" })
      .where("subject", "=", "P-0045")
      .execute();
    expect(await open()).toEqual({ open: 1 });
  });
});

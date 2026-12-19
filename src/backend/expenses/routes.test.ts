// Costos fijos against the real server (CU-15, RF-RE-03; RF-GE-07, ADR-0034): the screen, saving a cost,
// confirming a recurring one and reading a receipt's photo.
import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { testApp, type TestApp } from "@backend/app/testApp";
import { dailyTask } from "@backend/daily/fixedCosts";
import { webpPhoto } from "@backend/reading/testReading";
import type { ExpensesData, FixedCost } from "@shared/expenses/types";

const cost = {
  category: "Servicios",
  name: "Luz",
  paidOn: "2026-12-07",
  amount: 86400.25,
  isRecurring: false,
  receiptName: null,
  reading: null,
};

const post = (app: TestApp, path: string, sent: { body: unknown; key?: string }): Promise<Response> =>
  app.request(`/api/expenses/${path}`, {
    method: "POST",
    body: JSON.stringify(sent.body),
    headers: { "Content-Type": "application/json", ...(sent.key ? { "Idempotency-Key": sent.key } : {}) },
  });
const screen = async (app: TestApp): Promise<ExpensesData> =>
  (await app.request("/api/expenses/expenses")).json() as Promise<ExpensesData>;

// A recurring cost paid in November, then December's created by the daily task.
const withRecurring = async (): Promise<{ app: TestApp; id: string }> => {
  const app = await testApp();
  await post(app, "add", {
    body: { ...cost, name: "Agua", paidOn: "2026-11-20", amount: 21300, isRecurring: true },
  });
  await dailyTask({ db: app.db, filesDir: app.filesDir, clock: () => new Date("2026-12-16T15:00:00.000Z") });
  const [line] = (await screen(app)).recurring;
  return { app, id: line?.id ?? "" };
};

describe("the screen", () => {
  it("CU-15: nothing this month yet; Administración's categories, today, the month and the AI spending", async () => {
    expect(await screen(await testApp())).toEqual({
      costs: [],
      recurring: [],
      categories: ["Alquiler", "Sueldos", "Servicios", "Impuestos", "Otros"],
      today: "2026-12-16",
      monthName: "diciembre",
      spend: "ok",
    });
  });

  it("RF-RE-03: this month's costs by the day they were paid; another month's are not shown", async () => {
    const app = await testApp();
    await post(app, "add", { body: { ...cost, name: "Gas", paidOn: "2026-12-10" } });
    await post(app, "add", { body: { ...cost, name: "Agua", paidOn: "2026-11-30" } });
    await post(app, "add", { body: cost });
    expect((await screen(app)).costs.map(({ name }) => name)).toEqual(["Luz", "Gas"]);
  });
});

describe("saving a cost", () => {
  it("RF-RE-03: in pesos, with its category and its receipt's name; the screen lists it", async () => {
    const app = await testApp();
    const body = { ...cost, category: "Impuestos", name: " Ingresos brutos ", receiptName: "iibb.jpg" };
    const saved = (await (await post(app, "add", { body: body })).json()) as FixedCost;
    expect(saved).toEqual({
      ...{ id: expect.any(String), category: "Impuestos", name: "Ingresos brutos", paidOn: "2026-12-07" },
      ...{ amount: 86400.25, isRecurring: false, receiptName: "iibb.jpg" },
    });
    expect((await screen(app)).costs).toEqual([saved]);
    expect(await app.db.selectFrom("fixed_cost").select(["amount_cents", "month"]).execute()).toEqual([
      { amount_cents: 8_640_025, month: "2026-12" },
    ]);
  });

  it.each([
    ["a category not in Administración", { category: "Viajes" }],
    ["nothing said of what it was", { name: " " }],
    ["an amount of 0", { amount: 0 }],
    ["a day that is not a date", { paidOn: "ayer" }],
    ["a reading that is not one", { reading: { readingId: "r1", isCorrected: false } }],
  ])("RF-RE-03: %s is refused with 400", async (_, change) => {
    const app = await testApp();
    expect((await post(app, "add", { body: { ...cost, ...change } })).status).toBe(400);
    expect((await screen(app)).costs).toEqual([]);
  });

  it("ADR-0028 §6: sent again with the same Idempotency-Key, it is saved once", async () => {
    const app = await testApp();
    await post(app, "add", { body: cost, key: "add-once" });
    await post(app, "add", { body: cost, key: "add-once" });
    expect((await screen(app)).costs).toHaveLength(1);
  });
});

describe("confirming a recurring cost", () => {
  it("RF-RE-03: the recurring one waits this month with last month's amount", async () => {
    const { app, id } = await withRecurring();
    expect((await screen(app)).recurring).toEqual([
      { id, category: "Servicios", name: "Agua", amount: 21300 },
    ]);
  });

  it("RF-RE-03: one tap confirms it, paid today, and it leaves the ones to confirm", async () => {
    const { app, id } = await withRecurring();
    const confirmed = (await (await post(app, "confirm", { body: { costId: id } })).json()) as FixedCost;
    expect(confirmed).toEqual({
      ...{ id, category: "Servicios", name: "Agua", paidOn: "2026-12-16", amount: 21300 },
      ...{ isRecurring: true, receiptName: null },
    });
    expect(await screen(app)).toMatchObject({ costs: [confirmed], recurring: [] });
  });

  it("ADR-0022 §5: one already confirmed is not confirmed again (409); an unknown one is 404", async () => {
    const { app, id } = await withRecurring();
    await post(app, "confirm", { body: { costId: id } });
    const again = await post(app, "confirm", { body: { costId: id } });
    expect([again.status, ((await again.json()) as { code: string }).code]).toEqual([
      409,
      "cost_already_confirmed",
    ]);
    expect((await post(app, "confirm", { body: { costId: "nadie" } })).status).toBe(404);
  });

  it("RF-RE-03: without the cost it is refused with 400", async () => {
    expect((await post(await testApp(), "confirm", { body: { costId: "" } })).status).toBe(400);
  });

  it("ADR-0028 §6: sent again with the same Idempotency-Key, it answers the same", async () => {
    const { app, id } = await withRecurring();
    const first = await (await post(app, "confirm", { body: { costId: id }, key: "confirm-once" })).json();
    expect(await (await post(app, "confirm", { body: { costId: id }, key: "confirm-once" })).json()).toEqual(
      first,
    );
  });
});

describe("reading a receipt's photo (CU-18)", () => {
  it("RF-GE-07: saved from the photo, the photo is deleted and the reading says whether it was corrected", async () => {
    const app = await testApp();
    const response = await app.request("/api/expenses/read", {
      method: "POST",
      body: webpPhoto(3),
      headers: { "Content-Type": "image/webp" },
    });
    const { readingId, document } = (await response.json()) as { readingId: string; document: unknown };
    expect(document).toEqual({
      name: "Gas · factura de noviembre",
      category: "Servicios",
      amount: 24600,
      paidOn: "2026-12-10",
    });
    expect(readdirSync(app.filesDir)).toHaveLength(1);
    await post(app, "add", {
      body: { ...cost, receiptName: "gas.jpg", reading: { readingId, isCorrected: false } },
    });
    expect(readdirSync(app.filesDir)).toEqual([]);
    expect(await app.db.selectFrom("ai_reading").select(["file_hash", "is_corrected"]).execute()).toEqual([
      { file_hash: null, is_corrected: 0 },
    ]);
  });
});

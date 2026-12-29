// Opening, closing and reopening the cash register against the real server (CU-10, RF-VE-13, RF-VE-09, RNF-08;
// ADR-0022 §5).
import { describe, expect, it } from "vitest";
import { shownAnomalies } from "@backend/app/shownAnomalies";
import { addSale, ids, testSales, type SalesApp } from "./salesFixtures";

const DAY = "2026-12-16";

const codeOf = async (response: Response): Promise<[number, string]> => [
  response.status,
  ((await response.json()) as { code: string }).code,
];

// Opened with 25 000 of change; 8 000 in cash, 3 000 by Mercado Pago, 5 000 on account and a voided 999.
const withDay = async (): Promise<SalesApp> => {
  const app = await testSales();
  await app.post("open", { day: DAY, time: "08:30", change: 25_000 });
  await addSale(app, { id: "s1", total: 8000, lines: [[ids.tape, 1, 8000]] });
  await addSale(app, { id: "s2", total: 3000, paymentMethod: "mp", lines: [[ids.tape, 1, 3000]] });
  await addSale(app, { id: "s3", total: 5000, paymentMethod: "account", lines: [[ids.tape, 1, 5000]] });
  await addSale(app, { id: "s4", total: 999, lines: [[ids.tape, 1, 999]] });
  await app.post("void", { saleId: "s4", reason: "x" });
  return app;
};

const counted = (cash: number, mp = 3000) => ({
  day: DAY,
  counted: [
    { paymentMethod: "cash", amount: cash },
    { paymentMethod: "mp", amount: mp },
  ],
});

describe("opening the cash register (POST /api/sales/open)", () => {
  it("RF-VE-13: the time given on the shop's clock, the change and who opened it", async () => {
    const app = await testSales();
    const response = await app.post("open", { day: DAY, time: "08:30", change: 25_000.5 });
    expect(await response.json()).toEqual({ time: "08:30", by: "user@example.com", change: 25_000.5 });
    expect(await app.db.selectFrom("cash_register").selectAll().execute()).toEqual([
      expect.objectContaining({ day: DAY, opened_at: "2026-12-16T11:30:00.000Z", change_cents: 2_500_050 }),
    ]);
  });

  it("RF-VE-13: once a day (409); a day still to come cannot be opened (400)", async () => {
    const app = await withDay();
    expect(await codeOf(await app.post("open", { day: DAY, time: "09:00", change: 1 }))).toEqual([
      409,
      "cash_already_open",
    ]);
    expect(await codeOf(await app.post("open", { day: "2026-12-17", time: "09:00", change: 1 }))).toEqual([
      400,
      "future_day",
    ]);
  });

  it.each([
    ["a time that is not one", { day: DAY, time: "25:00", change: 0 }],
    ["a negative change", { day: DAY, time: "08:00", change: -1 }],
    ["without the day", { time: "08:00", change: 0 }],
  ])("RF-VE-13: %s, 400", async (_, body) => {
    expect((await (await testSales()).post("open", body)).status).toBe(400);
  });

  it("ADR-0028 §6: sent again with the same Idempotency-Key, the first answer", async () => {
    const app = await testSales();
    const key = { "Idempotency-Key": "open-1" };
    await app.post("open", { day: DAY, time: "08:30", change: 1 }, key);
    expect((await app.post("open", { day: DAY, time: "08:30", change: 1 }, key)).status).toBe(200);
  });
});

describe("closing the cash register (POST /api/sales/close)", () => {
  it("RF-VE-09: everything matched: closed, the counts kept and nothing in Anomalías", async () => {
    const app = await withDay();
    const response = await app.post("close", counted(33_000));
    expect(await response.json()).toMatchObject({ time: "12:00", by: "user@example.com", differences: [] });
    const counts = await app.db.selectFrom("cash_count").selectAll().orderBy("payment_method").execute();
    expect(counts.map((row) => [row.payment_method, row.expected_cents, row.counted_cents])).toEqual([
      ["cash", 3_300_000, 3_300_000],
      ["credit", 0, 0],
      ["debit", 0, 0],
      ["mp", 300_000, 300_000],
      ["transfer", 0, 0],
    ]);
    expect(await app.anomalies()).toEqual([]);
  });

  it("RF-VE-09: a difference closes it all the same and goes to Anomalías; a method not counted, as nothing", async () => {
    const app = await withDay();
    const response = await app.post("close", {
      day: DAY,
      counted: [{ paymentMethod: "cash", amount: 31_000 }],
    });
    expect(((await response.json()) as { differences: unknown }).differences).toEqual([
      { paymentMethod: "cash", amount: -2000 },
      { paymentMethod: "mp", amount: -3000 },
    ]);
    expect((await app.anomalies()).filter(({ type }) => type === "cashDifference")).toMatchObject([
      { subject: "Efectivo · faltan $ 2.000, Mercado Pago · faltan $ 3.000" },
    ]);
    // RF-AN-01: Anomalías compares what was expected and counted of the methods that were off.
    expect(
      (await shownAnomalies(app)).find(({ title }) => title === "Diferencia en el cierre de caja"),
    ).toMatchObject({
      title: "Diferencia en el cierre de caja",
      what: "Efectivo · faltan $ 2.000, Mercado Pago · faltan $ 3.000",
      detail: { type: "compare", expected: ["Esperado", "$ 36.000"], found: ["Contado", "$ 31.000"] },
    });
  });

  it("RF-VE-09: what was over is said in words too, never as a negative amount", async () => {
    const app = await withDay();
    await app.post("close", counted(34_000, 2500));
    const [anomaly] = (await app.anomalies()).filter(({ type }) => type === "cashDifference");
    expect(anomaly?.subject).toBe("Efectivo · sobran $ 1.000, Mercado Pago · faltan $ 500");
  });

  it("RF-VE-09: a register not opened or already closed answers 409", async () => {
    const app = await withDay();
    expect(await codeOf(await app.post("close", { ...counted(1), day: "2026-12-15" }))).toEqual([
      409,
      "cash_not_open",
    ]);
    await app.post("close", counted(33_000));
    expect(await codeOf(await app.post("close", counted(33_000)))).toEqual([409, "cash_closed"]);
  });

  it.each([
    ["a payment method that is not one", { day: DAY, counted: [{ paymentMethod: "gold", amount: 1 }] }],
    ["a negative amount", { day: DAY, counted: [{ paymentMethod: "cash", amount: -1 }] }],
  ])("RF-VE-09: %s, 400", async (_, body) => {
    expect((await (await withDay()).post("close", body)).status).toBe(400);
  });

  it("ADR-0028 §6: sent again with the same Idempotency-Key, closed once", async () => {
    const app = await withDay();
    const key = { "Idempotency-Key": "close-1" };
    await app.post("close", counted(30_000), key);
    expect((await app.post("close", counted(30_000), key)).status).toBe(200);
    expect((await app.anomalies()).filter(({ type }) => type === "cashDifference")).toHaveLength(1);
  });
});

describe("reopening it (POST /api/sales/reopen)", () => {
  it("RNF-08: «Deshacer» leaves it open, without its counts, and its difference leaves Anomalías", async () => {
    const app = await withDay();
    await app.post("close", counted(30_000));
    expect(await (await app.post("reopen", { day: DAY })).json()).toEqual({ day: DAY });
    expect((await app.day(DAY)).close).toBeNull();
    expect(await app.db.selectFrom("cash_count").selectAll().execute()).toEqual([]);
    const differences = async () => (await app.anomalies()).filter(({ type }) => type === "cashDifference");
    expect(await differences()).toMatchObject([{ closed_at: expect.any(String) }]);
    app.setNow("2026-12-16T22:00:00.000Z");
    await app.post("close", counted(30_000));
    expect((await differences()).filter(({ closed_at }) => !closed_at)).toHaveLength(1);
  });

  it("RNF-08: one that is not closed answers 409; without the day, 400", async () => {
    const app = await withDay();
    expect(await codeOf(await app.post("reopen", { day: DAY }))).toEqual([409, "cash_not_closed"]);
    expect((await app.post("reopen", {})).status).toBe(400);
  });

  it("ADR-0028 §6: sent again with the same Idempotency-Key, the first answer", async () => {
    const app = await withDay();
    await app.post("close", counted(33_000));
    const key = { "Idempotency-Key": "reopen-1" };
    await app.post("reopen", { day: DAY }, key);
    expect((await app.post("reopen", { day: DAY }, key)).status).toBe(200);
  });
});

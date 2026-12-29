// CU-25, RF-SC-15, RF-VE-09: the closed cash says what arrived after it was closed: what its count could not expect.
import { expect, it } from "vitest";
import { addSale, ids, testSales, type SalesApp, type TestSale } from "./salesFixtures";

const DAY = "2026-12-16";
const before = "2026-12-16T14:00:00.000Z";
const closing = "2026-12-16T21:00:00.000Z";

const sell = async (app: SalesApp, given: Omit<TestSale, "lines">, writtenAt: string): Promise<void> => {
  await addSale(app, { ...given, lines: [[ids.tape, 1, given.total]] });
  await app.db.updateTable("sale").set({ created_at: writtenAt }).where("id", "=", given.id).execute();
};
const closed = async (): Promise<SalesApp> => {
  const app = await testSales();
  await app.post("open", { day: DAY, time: "08:30", change: 0 });
  await sell(app, { id: "s1", soldAt: before, total: 1000 }, before);
  app.setNow(closing);
  await app.post("close", { day: DAY, counted: [{ paymentMethod: "cash", amount: 1000 }] });
  return app;
};
const lateOf = async (app: SalesApp) => (await app.day(DAY)).close?.late;

it("with nothing after it, nothing", async () => {
  expect(await lateOf(await closed())).toBeNull();
});

it("how many and for how much, by payment method", async () => {
  const app = await closed();
  const later = "2026-12-17T12:00:00.000Z";
  await sell(app, { id: "s2", soldAt: before, total: 8000 }, later);
  await sell(app, { id: "s3", soldAt: before, total: 6000, paymentMethod: "mp" }, later);
  await sell(app, { id: "s4", soldAt: before, total: 4000, paymentMethod: "mp" }, later);
  expect(await lateOf(app)).toEqual({
    count: 3,
    amounts: [
      { paymentMethod: "cash", amount: 8000 },
      { paymentMethod: "mp", amount: 10_000 },
    ],
  });
});

it("not a voided one, nor on account (it is not in the cash), nor one made once it was closed, nor from paper", async () => {
  const app = await closed();
  const later = "2026-12-16T22:00:00.000Z";
  await sell(app, { id: "s2", soldAt: before, total: 8000 }, later);
  await app.post("void", { saleId: "s2", reason: "x" });
  await sell(app, { id: "s3", soldAt: before, total: 1, paymentMethod: "account" }, later);
  await sell(app, { id: "s4", soldAt: later, total: 2 }, later);
  await sell(app, { id: "s5", soldAt: null, total: 3 }, later);
  expect(await lateOf(app)).toBeNull();
});

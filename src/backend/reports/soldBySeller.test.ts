// RF-RE-06: what each person sold in the period, against the real server: a return and a void count against who sold, what
// nobody knows who sold is said apart, and with one seller there is nothing to tell apart.
import { expect, it } from "vitest";
import { commonIds } from "@backend/db/seed/commonIds";
import { addReturn, addSale, ids, reportsApp, type ReportsApp, type TestSale } from "./reportsFixtures";

const [ana, beto, caro] = commonIds.users;
const day = "2026-12-16";

const withNames = async (): Promise<ReportsApp> => {
  const app = await reportsApp();
  for (const [id, name] of [
    [ana, "Ana Prueba"],
    [beto, "Beto Prueba"],
  ] as const)
    await app.db.updateTable("authorized_user").set({ name }).where("id", "=", id).execute();
  return app;
};
const cable = (id: string, quantity: number, more: Partial<TestSale>): TestSale => ({
  ...{ id, day, time: "09:15", total: quantity * 2000, lines: [[ids.cable, quantity, 2000, 1200]] },
  ...more,
});

it("RF-RE-06: amount, how many and profit of each, the most first; returns and voids out of who sold", async () => {
  const app = await withNames();
  await addSale(app, cable("a1", 10, { soldBy: ana }));
  await addSale(app, cable("a2", 5, { soldBy: ana, method: "mp", invoice: "A" }));
  await addReturn(app, { saleId: "a2", line: 0, quantity: 2, amount: 4000, day });
  await addSale(app, cable("a3", 50, { soldBy: ana, isVoided: true }));
  await addSale(app, cable("b1", 20, { soldBy: beto }));
  await addSale(app, cable("p1", 1, { time: null }));
  // Only voided: they sold nothing.
  await addSale(app, cable("c1", 9, { soldBy: caro, isVoided: true }));
  const { periods } = await app.screen();
  expect(periods.day.bySeller).toEqual({
    sellers: [
      { id: beto, name: "Beto Prueba", amount: 40_000, count: 1, profit: 16_000 },
      { id: ana, name: "Ana Prueba", amount: 26_000, count: 2, profit: 10_400 },
    ],
    unknown: 2000,
  });
  expect(periods.day.sales).toBe(68_000);
});

it("RF-RE-06: the same amount, by name", async () => {
  const app = await withNames();
  await addSale(app, cable("b1", 1, { soldBy: beto }));
  await addSale(app, cable("a1", 1, { soldBy: ana }));
  const { bySeller } = (await app.screen()).periods.day;
  expect(bySeller).toMatchObject({ sellers: [{ name: "Ana Prueba" }, { name: "Beto Prueba" }], unknown: 0 });
});

it("RF-RE-06: one person, with sales of nobody knows who: nothing to tell apart", async () => {
  const app = await withNames();
  await addSale(app, cable("a1", 1, { soldBy: ana }));
  await addSale(app, cable("p1", 1, { time: null }));
  expect((await app.screen()).periods.day.bySeller).toBeNull();
});

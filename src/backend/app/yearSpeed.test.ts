// RNF-20 `time.server`: the heavy screens over a full database: 7,000 products and two years of 60 sales a day. While one is
// worked out every other request waits, a sale included. The runners are not the server and are not alike, so what is
// checked is not a time but how many times over each screen works what going once over every line sold takes, on the
// same machine and in the same minute: a query that goes through a table for each row is tens of times over. The CPU time of
// this thread, the fastest of five.
import { beforeAll, describe, expect, it } from "vitest";
import { postJson } from "./postJson";
import { seededApp } from "./seededApp";
import type { TestApp } from "./testApp";
import { customerId } from "./yearDiceFixtures";
import { addYear } from "./yearFixtures";

let app: TestApp;
let onceOver: number;

const fastest = async (work: () => Promise<unknown>): Promise<number> => {
  const times: number[] = [];
  for (let run = 0; run < 5; run += 1) {
    const began = process.threadCpuUsage();
    await work();
    const { user, system } = process.threadCpuUsage(began);
    times.push((user + system) / 1000);
  }
  return Math.min(...times);
};

const everyLine = (): Promise<unknown> =>
  app.db
    .selectFrom("sale")
    .crossJoin("sale_line as line")
    .select((eb) => eb.fn.sum("line.unit_cost_e4").as("cost"))
    .whereRef("line.sale_id", "=", "sale.id")
    .execute();

beforeAll(async () => {
  app = await seededApp();
  await addYear(app.db, "2026-12-16", { products: 7000, days: 730, salesPerDay: 60, linesPerSale: 7 });
  onceOver = await fastest(everyLine);
}, 120_000);

const timesOver = async (ask: () => Promise<Response>): Promise<number> => {
  expect((await ask()).status).toBe(200);
  return (await fastest(ask)) / onceOver;
};

// About twice what each takes today.
it.each([
  ["/api/reports/now", 5],
  ["/api/reports/year", 10],
  ["/api/count/count", 4],
  // Every device asks for it after every sale: the best sellers are worked out once (RF-VE-14, ADR-0029 §8).
  ["/api/catalog/changes?since=1000000&sellers=", 0.4],
  ["/api/customers/customers", 3],
])("RNF-20: %s goes over no more than %f times every line sold", { timeout: 60_000 }, async (path, most) => {
  expect(await timesOver(() => app.request(path))).toBeLessThan(most);
});

// Every purchase on account of the two years, and every payment, is of the same one: over 6,000 of each.
describe("RNF-20, RF-CC-03: a customer of many purchases", { timeout: 60_000 }, () => {
  const id = customerId(1);
  beforeAll(async () => {
    const { db } = app;
    await db.updateTable("sale").set({ customer_id: id }).where("payment_method", "=", "account").execute();
    await db.updateTable("account_payment").set({ customer_id: id }).execute();
  });

  it("its account", async () => {
    expect(await timesOver(() => app.request(`/api/customers/customer/${id}`))).toBeLessThan(4);
  });

  it("a payment to it", async () => {
    const paid = { customerId: id, amount: 1000, method: "cash" };
    expect(await timesOver(() => app.request("/api/customers/charge", postJson(paid)))).toBeLessThan(6);
  });
});

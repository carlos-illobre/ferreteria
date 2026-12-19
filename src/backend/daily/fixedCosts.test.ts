// The daily task of the recurring fixed costs (ADR-0037 §2, RF-RE-03): this month's, once, with the latest amount.
import { describe, expect, it } from "vitest";
import { testApp, type TestApp } from "@backend/app/testApp";
import { dailyTask } from "./fixedCosts";

const at = (instant: string) => (): Date => new Date(instant);
const december = at("2026-12-16T15:00:00.000Z");

interface Added {
  month: string;
  amount?: number;
  isRecurring?: boolean;
}

// Straight into the table: a request would run the daily tasks by itself (ADR-0037 §1).
const add = async (app: TestApp, { month, amount = 48000, isRecurring = true }: Added): Promise<void> => {
  await app.db
    .insertInto("fixed_cost")
    .values({
      ...{ id: crypto.randomUUID(), category: "Otros", name: "Seguro", amount_cents: amount * 100 },
      ...{ paid_day: `${month}-05`, month, is_recurring: isRecurring ? 1 : 0, recurring_from_id: null },
      ...{ receipt_name: null, created_at: `${month}-05T15:00:00.000Z` },
    })
    .execute();
};
const toConfirm = async (app: TestApp): Promise<unknown> =>
  app.db
    .selectFrom("fixed_cost")
    .select(["name", "amount_cents", "month", "paid_day", "is_recurring"])
    .where("paid_day", "is", null)
    .orderBy("month")
    .execute();

describe("recurring fixed costs (daily task)", () => {
  it("ADR-0037 §2: this month's is created to confirm, once however many times it runs", async () => {
    const app = await testApp();
    await add(app, { month: "2026-11" });
    await dailyTask({ db: app.db, filesDir: app.filesDir, clock: december });
    await dailyTask({ db: app.db, filesDir: app.filesDir, clock: december });
    expect(await toConfirm(app)).toEqual([
      { name: "Seguro", amount_cents: 4_800_000, month: "2026-12", paid_day: null, is_recurring: 1 },
    ]);
  });

  it("ADR-0037 §2: after months without use only this month's is created, with the latest month's amount", async () => {
    const app = await testApp();
    await add(app, { month: "2026-09", amount: 40000 });
    await dailyTask({ db: app.db, filesDir: app.filesDir, clock: at("2026-10-10T15:00:00.000Z") });
    await app.db
      .updateTable("fixed_cost")
      .set({ amount_cents: 4_500_000 })
      .where("month", "=", "2026-10")
      .execute();
    await dailyTask({ db: app.db, filesDir: app.filesDir, clock: december });
    expect(await toConfirm(app)).toEqual([
      { name: "Seguro", amount_cents: 4_500_000, month: "2026-10", paid_day: null, is_recurring: 1 },
      { name: "Seguro", amount_cents: 4_500_000, month: "2026-12", paid_day: null, is_recurring: 1 },
    ]);
  });

  it("RF-RE-03: one that does not repeat, or one added this month, waits for next month", async () => {
    const app = await testApp();
    await add(app, { month: "2026-11", isRecurring: false });
    await add(app, { month: "2026-12" });
    await dailyTask({ db: app.db, filesDir: app.filesDir, clock: december });
    expect(await toConfirm(app)).toEqual([]);
  });
});

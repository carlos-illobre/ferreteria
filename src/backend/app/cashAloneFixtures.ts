// Tests only (ADR-0046, RF-VE-13, RF-VE-09): what the cash registers that open and close by themselves leave, as the screens show it, on days
// that really go by, while the session of testApp lasts. Each test file that uses it restores its mocks.
import type { CashClose, SalesDay } from "@shared/sales/types";
import { postJson } from "./postJson";
import { seededAt } from "./seededApp";
import { daysGoBy } from "./sureClockFixtures";
import type { TestApp } from "./testApp";

export const [monday, tuesday, wednesday] = ["2026-12-21", "2026-12-22", "2026-12-23"] as const;

export interface CashDays {
  // «2026-12-21 18:42», on the shop's clock.
  at: (day: string, time: string) => void;
  day: (date: string) => Promise<SalesDay>;
  act: (action: string, body: object) => Promise<Response>;
  // Its answer, and the anomalies of the cash registers that are open, by kind and day: «cashAutoOpened 2026-12-22».
  close: (day: string, cash: number) => Promise<CashClose>;
  open: () => Promise<string[]>;
}

// The daily tasks go on by themselves after the answer: one of Monday's ending on Wednesday would take the days that the test
// skips for a clock that jumped (RNF-33), and then the cash registers do nothing by themselves. Before the first request.
export const withoutDailyTasks = async ({ db }: Pick<TestApp, "db">): Promise<void> => {
  const days = [seededAt.slice(0, 10), monday, tuesday, wednesday];
  await db
    .insertInto("daily_run")
    .values(days.map((day) => ({ day, started_at: seededAt })))
    .execute();
};

export const cashInstant = (day: string, time: string): string =>
  new Date(`${day}T${time}:00-03:00`).toISOString();

export const cashDays = (app: TestApp): CashDays => {
  const go = daysGoBy(app, seededAt);
  const act = (action: string, body: object): Promise<Response> =>
    app.request(`/api/sales/${action}`, postJson(body));
  return {
    at: (day, time) => go(cashInstant(day, time)),
    day: async (date) => (await app.request(`/api/sales/day?date=${date}`)).json() as Promise<SalesDay>,
    act,
    close: async (day, cash) =>
      (
        await act("close", { day, counted: [{ paymentMethod: "cash", amount: cash }] })
      ).json() as Promise<CashClose>,
    open: async () => {
      const rows = await app.db
        .selectFrom("anomaly")
        .select("key")
        .where("type", "in", ["cashAutoOpened", "cashAutoClosed"])
        .where("closed_at", "is", null)
        .orderBy("key")
        .execute();
      return rows.map(({ key }) => key.replace(":", " "));
    },
  };
};

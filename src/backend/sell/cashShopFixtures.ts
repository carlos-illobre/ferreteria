// Tests only (ADR-0046, RF-VE-13): the shop selling at the counter on days that go by, by any person.
import { cashDays, monday, withoutDailyTasks, type CashDays } from "@backend/app/cashAloneFixtures";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import type { PaymentMethodId } from "@shared/sell/types";
import { ids, line, sale } from "./sellFixtures";

export interface CashShop extends CashDays {
  app: TestApp;
  sell: (price: number, paymentMethod?: PaymentMethodId) => Promise<Response>;
}

export const cashShop = async (): Promise<CashShop> => {
  const app = await seededApp();
  await withoutDailyTasks(app);
  const sell = (price: number, paymentMethod: PaymentMethodId = "cash") =>
    app.request(
      "/api/sell/charge",
      postJson(sale([line(ids.wrench, { manualPrice: price })], { paymentMethod })),
    );
  return { ...cashDays(app), app, sell };
};

export const saleIdOf = async (response: Response): Promise<string> =>
  ((await response.json()) as { saleId: string }).saleId;

// Monday: opened with 1000; 3000 in cash at 10:00 and 5000 by Mercado Pago at 18:42.
export const leftOpen = async (): Promise<CashShop> => {
  const all = await cashShop();
  all.at(monday, "08:00");
  await all.act("open", { day: monday, time: "08:00", change: 1000 });
  all.at(monday, "10:00");
  await all.sell(3000);
  all.at(monday, "18:42");
  await all.sell(5000, "mp");
  return all;
};

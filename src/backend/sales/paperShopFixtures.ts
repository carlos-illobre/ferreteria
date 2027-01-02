// Tests only (ADR-0046, RF-VE-05, RF-VE-13): the shop noting sales on paper, on days that go by.
import { cashDays, monday, tuesday, withoutDailyTasks, type CashDays } from "@backend/app/cashAloneFixtures";
import { ids, testSales, type SalesApp } from "./salesFixtures";

export interface PaperShop extends CashDays {
  app: SalesApp;
  // Notes a sale on paper, in cash.
  note: (day: string, price: number) => Promise<Response>;
}

export const paperShop = async (): Promise<PaperShop> => {
  const app = await testSales();
  await withoutDailyTasks(app);
  const days = cashDays(app);
  const note = (day: string, price: number) =>
    days.act("paper", {
      ...{ day, reading: null },
      sales: [
        {
          lines: [{ productId: ids.tape, quantity: 1, price }],
          ...{ paymentMethod: "cash", invoiceType: "B", customerId: null },
        },
      ],
    });
  return { ...days, app, note };
};

// Monday, with a sale of 3000 at 10:00, closed by itself on Tuesday at 09:00.
export const closedAlone = async (): Promise<PaperShop> => {
  const all = await paperShop();
  all.at(monday, "10:00");
  await all.note(monday, 3000);
  all.at(tuesday, "09:00");
  await all.note(tuesday, 500);
  return all;
};

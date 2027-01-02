// CU-10 mocks: the invented days of sales and their cash register.
import type { CashClose, CashOpening, HourSales, SalesDay } from "@shared/sales/types";
import { today } from "@domain/mocks/today";
import { todaySales } from "./todaySales";

const opening: CashOpening = { time: "08:30", by: "Usuario de prueba", change: 25000 };

const hours: HourSales[] = [
  ...[
    { hour: "9", amount: 12000 },
    { hour: "10", amount: 36000 },
    { hour: "11", amount: 26000 },
  ],
  ...[
    { hour: "12", amount: 0 },
    { hour: "15", amount: 21000 },
    { hour: "16", amount: 70000 },
  ],
  ...[
    { hour: "17", amount: 18000 },
    { hour: "18", amount: 116000 },
  ],
];

const closedFine: CashClose = { time: "19:05", by: "Usuario de prueba", differences: [], late: null };

// Today: the cash register open since 08:30, with sales.
export const todayNormal: SalesDay = {
  ...{ date: today, pastLabel: null, sales: todaySales, opening, close: null, uncounted: null },
  moves: { paid: [], givenBack: [] },
  ...{ hours, busiest: "16 a 19 h" },
};

// RF-VE-13, RF-VE-09: a day nobody opened nor closed: both happened by themselves, and the money was not counted.
export const leftAlone = "2026-12-07";

// «Un día anterior»: the same day without the last two sales, none voided, closed.
const closedDay = (date: string, pastLabel: string): SalesDay => ({
  ...todayNormal,
  close: {
    ...closedFine,
    // CU-25: two of its sales arrived once it was closed.
    late: {
      count: 2,
      amounts: [
        { paymentMethod: "cash", amount: 26_000 },
        { paymentMethod: "transfer", amount: 21_000 },
      ],
    },
  },
  // RF-VE-09: a payment of an account, and a sale of the day before given back.
  moves: {
    paid: [{ paymentMethod: "cash", amount: 12_000 }],
    givenBack: [{ paymentMethod: "mp", amount: 5000 }],
  },
  ...{ date, pastLabel },
  sales: todaySales.slice(2).map((sale, index) => ({
    ...{ ...sale, voidNote: null, inCash: sale.paymentMethod === "account" ? 0 : sale.total },
    // RF-VE-20: two people sold that day.
    seller: sale.seller && index % 2 ? { id: "u2", name: "Ana Prueba" } : sale.seller,
  })),
});

export const pastDay = (date: string, pastLabel: string): SalesDay => {
  const day = closedDay(date, pastLabel);
  if (date !== leftAlone) return day;
  return {
    ...day,
    opening: { ...opening, time: "09:12", isAutomatic: true },
    close: null,
    uncounted: { time: "18:42", closedWith: "sale", expected: 214_000, late: null },
  };
};

// The mock backend (ADR-0046): the same exports as api.ts, for development, previews, visual and store tests.
import { mockDelay } from "@lib/dev/mockDelay";
import { customers } from "@domain/mocks/customers";
import { pricingSettings } from "@domain/mocks/pricingSettings";
import { today } from "@domain/mocks/today";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { weekdayName } from "@modules/es-ar/shared/weekdayName";
import { notGivenBack } from "@shared/sales/givenBackText";
import { expectedWith } from "@shared/sales/cashTotals";
import type {
  AccountPaid,
  CashClose,
  CashOpening,
  ChangeOpening,
  CloseCash,
  DayCash,
  DaySale,
  NotebookLine,
  OpenCash,
  PaperSales,
  ReadNotebook,
  ReturnSale,
  SalesData,
  SalesDay,
  VoidSale,
} from "@shared/sales/types";
import { countedMethods } from "@shared/sales/types";
import type { ReadingStage } from "@shared/reading/types";
import { notebookPage } from "./notebookPage";
import * as days from "./salesDays";

export type { SalesData };

const USER = "Usuario de prueba";
const NOW = "19:05";

// «2026-12-10» → «Jueves 10/12», the way the screen names a past day (RF-VE-12).
const dayLabel = (date: string): string => `${weekdayName(date)} ${dayMonth(date)}`;

// Today, or the day chosen (RF-VE-12).
export const getSalesDay = async (date: string = today): Promise<SalesDay> =>
  date === today ? days.todayNormal : days.pastDay(date, dayLabel(date));

export const getSalesData = async (): Promise<SalesData> => ({
  day: await getSalesDay(),
  today,
  user: USER,
  now: NOW,
  openingSample: { time: "08:30", by: USER, change: 25000 },
  customers,
  paperDays: 7,
  unitSteps: pricingSettings.unitSteps,
  spend: "ok",
});

const saleOf = (saleId: string): DaySale => days.todayNormal.sales.find(({ id }) => id === saleId) as DaySale;

// RF-VE-08: the purchase on account, paid in part in two times.
export const getAccountPaid: (saleId: string) => Promise<AccountPaid> = async () => ({
  payments: [
    { paymentId: "p2", method: "mp", amount: 20000 },
    { paymentId: "p1", method: "cash", amount: 30000 },
  ],
  worth: { "v8-0": 3200, "v8-1": 7000 },
});

// RF-VE-08: the sale voided at the mock's time.
export const saveVoid: (body: VoidSale, key: string) => Promise<DaySale> = async ({
  saleId,
  reason,
  isMoneyBack,
}) => ({
  ...saleOf(saleId),
  inCash: 0,
  voidNote: `Anulada a las ${NOW}. Motivo: «${reason}».${isMoneyBack === false ? ` ${notGivenBack}` : ""}`,
});

// RF-VE-08: the products returned leave the customer's quantities.
export const saveReturn: (body: ReturnSale, key: string) => Promise<DaySale> = async ({ saleId, lines }) => {
  const sale = saleOf(saleId);
  const back = (lineId: string): number => lines.find((line) => line.lineId === lineId)?.quantity ?? 0;
  return {
    ...sale,
    items: sale.items.map((item) => ({ ...item, quantity: item.quantity - back(item.lineId) })),
  };
};

// RF-VE-13: opened at the time given.
export const saveOpening: (body: OpenCash, key: string) => Promise<CashOpening> = async ({
  time,
  change,
}) => ({
  time,
  by: USER,
  change,
});

// RF-VE-13: the change corrected of the one that opened by itself.
export const saveChange: (body: ChangeOpening, key: string) => Promise<DayCash> = async ({ change }) => ({
  opening: { ...(days.todayNormal.opening as CashOpening), change },
  close: null,
  uncounted: null,
});

export const onSaleRecorded: (listener: () => void) => () => void = () => () => undefined;

// RF-VE-09: closing takes a moment; what differs from what today's sample expects.
export const saveClose: (body: CloseCash, key: string) => Promise<CashClose> = async ({ counted }) => {
  const { opening } = days.todayNormal;
  const differences = countedMethods
    .map((paymentMethod) => ({
      paymentMethod,
      amount:
        (counted.find((count) => count.paymentMethod === paymentMethod)?.amount ?? 0) -
        expectedWith(days.todayNormal, paymentMethod, opening?.change ?? 0),
    }))
    .filter(({ amount }) => amount !== 0);
  return mockDelay(900, { time: NOW, by: USER, differences, late: null });
};

// RNF-08: «Deshacer» of the close.
export const reopenCash: (day: string, key: string) => Promise<{ day: string }> = async (day) => ({ day });

// The reading takes a moment, and each sale comes in its time (RF-VE-05, ADR-0034 §9).
const stages: ReadingStage<NotebookLine>[] = [
  ...[40, 100].map((sent) => ({ stage: "sending" as const, sent, total: 100 })),
  { stage: "looking" },
  ...notebookPage.lines.map((element, at) => ({ stage: "element" as const, element, count: at + 1 })),
];
export const readNotebookPage: (
  photo: Blob,
  onStage: (stage: ReadingStage<NotebookLine>) => void,
) => Promise<ReadNotebook> = async (_, onStage) => {
  for (const stage of stages) {
    onStage(stage);
    await mockDelay(300);
  }
  return { ...notebookPage, readingId: null };
};
export const discardReading: (readingId: string) => Promise<void> = async () => undefined;

// RF-VE-05: the paper sales saved, each with its id.
export const savePaperSales: (body: PaperSales, key: string) => Promise<{ saleIds: string[] }> = async ({
  sales,
}) => ({
  saleIds: sales.map((_, index) => `paper-${index + 1}`),
});

// What the seller counted, until it is typed: a sample count, 2.000 short in cash.
export const countedSample = (expected: number, isCash: boolean): number | null =>
  expected - (isCash ? 2000 : 0);

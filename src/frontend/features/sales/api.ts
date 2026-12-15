import { devCase } from "@lib/dev/devCase";
import { mockDelay } from "@lib/dev/mockDelay";
import { customers } from "@domain/mocks/customers";
import { pricingSettings } from "@domain/mocks/pricingSettings";
import { today } from "@domain/mocks/today";
import type { CashOpening, SalesDay } from "@shared/sales/types";
import { dayMonth } from "@shared/dates/dayMonth";
import { weekdayName } from "@shared/dates/weekdayName";
import type { Customer, SaleUnit } from "@shared/sell/types";
import { notebookPage, type NotebookPage } from "./mocks/notebookPage";
import * as days from "./mocks/salesDays";

export interface SalesData {
  day: SalesDay;
  // The date today (the calendar of «Ver otro día» and the paper sales count back from it).
  today: string;
  // Who uses the app now: the one who opens or closes the cash register.
  user: string;
  // The time now (mock clock): what a void or the close records.
  now: string;
  // What «Abrir la caja» proposes: now and the usual change (RF-VE-13).
  openingSample: CashOpening;
  customers: Customer[];
  // RF-VE-05: paper sales are loaded up to this many days back (Administración).
  paperDays: number;
  // RF-VE-07: the step of each unit, for the quantities returned.
  unitSteps: Record<SaleUnit, number>;
}

// «2026-12-10» → «Jueves 10/12», the way the screen names a past day (RF-VE-12).
const dayLabel = (date: string): string => `${weekdayName(date)} ${dayMonth(date)}`;

// The mockup's «Un día anterior» opens on Thursday 10/12.
const PAST = "2026-12-10";

// ?case= (development only) picks the day of each case of the mockup's «Estados» panel.
const cases: Record<string, () => SalesDay> = {
  unopened: () => days.todayUnopened,
  empty: () => days.todayEmpty,
  closed: () => days.todayClosed,
  diff: () => days.todayWithDifference,
};

// Mock data until the backend exists: today, or the day chosen (RF-VE-12).
const todayOf = (): SalesDay => cases[devCase() ?? ""]?.() ?? days.todayNormal;

export const getSalesDay = async (date: string = today): Promise<SalesDay> =>
  date === today ? todayOf() : days.pastDay(date, dayLabel(date));

// ?case=past opens on the mockup's «Un día anterior»; «Volver a hoy» goes to the usual today.
const firstDay = async (): Promise<SalesDay> =>
  devCase() === "past" ? days.pastDay(PAST, dayLabel(PAST)) : getSalesDay();

export const getSalesData = async (): Promise<SalesData> => ({
  day: await firstDay(),
  today,
  user: "Usuario de prueba",
  now: "19:05",
  openingSample: { time: "08:30", by: "Usuario de prueba", change: 25000 },
  customers,
  paperDays: 7,
  unitSteps: pricingSettings.unitSteps,
});

// The backend records the opening (RF-VE-13), the void or return (RF-VE-08), the close (RF-VE-09)
// and the paper sales (RF-VE-05); closing takes a moment.
export const saveOpening = async (opening: CashOpening): Promise<CashOpening> => opening;
export const saveClose = async (): Promise<void> => mockDelay(900);

// The simulated photo of the notebook page and its reading, until the real ones (RF-VE-05).
export const takeNotebookPhoto = (): NotebookPage => notebookPage;
export const readNotebookPage = async (page: NotebookPage): Promise<NotebookPage> => mockDelay(1800, page);

// What the seller counted, until it is typed: the mockup's count, 2.000 short in cash.
export const countedSample = (expected: number, isCash: boolean): number => expected - (isCash ? 2000 : 0);

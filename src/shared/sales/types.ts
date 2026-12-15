// What Ventas del día y caja exchanges with the backend (CU-10, RF-VE-05, RF-VE-08, RF-VE-09,
// RF-VE-12, RF-VE-13). Amounts in pesos.
import type { InvoiceType, PaymentMethodId, SaleUnit } from "../sell/types";

// One product of a sale, as it was sold (no unit: by the unit, «un.»).
export interface DaySaleItem {
  name: string;
  quantity: number;
  unit: SaleUnit | null;
}

export interface DaySale {
  id: string;
  // null: loaded from paper, without time (RF-VE-05).
  time: string | null;
  // What was taken, in one line («Disco de corte Norton 115 mm · 10 un.»).
  summary: string;
  items: DaySaleItem[];
  total: number;
  paymentMethod: PaymentMethodId;
  invoiceType: InvoiceType;
  customer: string | null;
  // RF-VE-08: voided, with when and why («Anulada a las 16:20. Motivo: …»).
  voidNote: string | null;
}

// RF-VE-13: when the cash register was opened, by whom and with how much change in the drawer.
export interface CashOpening {
  time: string;
  by: string;
  change: number;
}

// What the count found different from what was expected (negative: missing).
export interface CashDifference {
  paymentMethod: PaymentMethodId;
  amount: number;
}

// RF-VE-09: the day's close and its differences (empty: everything matched).
export interface CashClose {
  time: string;
  by: string;
  differences: CashDifference[];
}

export interface HourSales {
  hour: string;
  amount: number;
}

// The sales and the cash register of one day (RF-VE-12: today or another day).
export interface SalesDay {
  date: string;
  // «Jueves 10/12»; null for today.
  pastLabel: string | null;
  sales: DaySale[];
  opening: CashOpening | null;
  close: CashClose | null;
  hours: HourSales[];
  // The stretch with the most movement («16 a 19 h»).
  busiest: string;
}

// The methods whose money is counted at the close; the customer account is not (it is owed).
export const countedMethods: PaymentMethodId[] = ["cash", "mp", "transfer", "debit", "credit"];

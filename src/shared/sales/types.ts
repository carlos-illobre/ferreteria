// What Ventas del día y caja exchanges with the backend (CU-10, RF-VE-05, RF-VE-08, RF-VE-09,
// RF-VE-12, RF-VE-13). Amounts in pesos.
import type { InferOutput } from "valibot";
import type { AccountPaymentMethod } from "../customers/types";
import type { AiSpend } from "../reading/types";
import type { Customer, InvoiceType, PaymentMethodId, SaleUnit, SoldBy } from "../sell/types";
import type {
  changeOpeningSchema,
  closeCashSchema,
  openCashSchema,
  paperSalesSchema,
  returnSaleSchema,
  voidSaleSchema,
} from "./schemas";

// One product of a sale, as it was sold (no unit: by the unit, «un.»).
export interface DaySaleItem {
  // The sale's line, which a return names (RF-VE-08).
  lineId: string;
  name: string;
  // What the customer still has: sold minus what was returned.
  quantity: number;
  unit: SaleUnit | null;
}

// RF-VE-19: who charged a sale, by the name of their Google account (RF-US-28).
export interface Seller {
  id: string;
  name: string;
}

export interface DaySale {
  id: string;
  // null: loaded from paper, without time (RF-VE-05).
  time: string | null;
  // What was taken, in one line («Disco de corte Norton 115 mm · 10 un.»).
  summary: string;
  items: DaySaleItem[];
  total: number;
  // RF-VE-08: what was given back with its returns; the sale counts for its total minus this.
  returned: number;
  // RF-VE-09: what the cash of its day keeps of it: less what was given back that same day; what is given back on a later
  // day leaves the cash of that day. On account, nothing: it is owed.
  inCash: number;
  paymentMethod: PaymentMethodId;
  invoiceType: InvoiceType;
  customer: string | null;
  // RF-VE-08: voided, with when and why («Anulada a las 16:20. Motivo: …»).
  voidNote: string | null;
  // RF-VE-19: null, nobody knows.
  seller: Seller | null;
  // RF-VE-19: who loaded it from paper, which does not say who sold.
  loadedBy: string | null;
}

// RF-VE-08: what one payment paid of a purchase on account, less what was given back.
export interface PaidPart {
  paymentId: string;
  method: AccountPaymentMethod;
  amount: number;
}

// GET /api/sales/accountPaid: what was paid of a purchase, the newest payment first, and what a unit of each line
// counts for when the customer keeps it.
export interface AccountPaid {
  payments: PaidPart[];
  worth: Record<string, number>;
}

// RF-VE-13: when the cash register was opened, by whom and with how much change in the drawer.
export interface CashOpening {
  time: string;
  by: string;
  change: number;
  // It opened by itself, with the first sale.
  isAutomatic?: boolean;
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
  // CU-25: what was sold before it was closed and arrived later, so what was counted could not have it; null: nothing.
  late: LateSales | null;
}

// RF-VE-09: the day closed by itself and nobody counted the money, so nobody knows whether it matched.
export interface CashUncounted {
  // When: the last sale of the day; without one, when it was opened.
  time: string;
  // «paper»: its sales were all loaded from paper on another day, without a time.
  closedWith: "sale" | "paper" | "none";
  // What there should have been then, in all.
  expected: number;
  late: LateSales | null;
}

// How the cash register of a day is: what correcting its change answers, since what there should be moves with it.
export interface DayCash {
  opening: CashOpening | null;
  close: CashClose | null;
  uncounted: CashUncounted | null;
}

export interface MethodAmount {
  paymentMethod: PaymentMethodId;
  amount: number;
}

// amounts: how much with each payment method, of the ones that are counted.
export interface LateSales {
  count: number;
  amounts: MethodAmount[];
}

export interface HourSales {
  hour: string;
  amount: number;
}

// RF-VE-09: the money of a day's cash besides its own sales, by payment method: what customers paid of their accounts, and
// what was given back that day of the accounts and of the sales of other days.
export interface CashMoves {
  paid: MethodAmount[];
  givenBack: MethodAmount[];
}

// The sales and the cash register of one day (RF-VE-12: today or another day).
export interface SalesDay {
  date: string;
  // «Jueves 10/12»; null for today.
  pastLabel: string | null;
  sales: DaySale[];
  moves: CashMoves;
  opening: CashOpening | null;
  close: CashClose | null;
  // null: open, or closed by whoever counted it.
  uncounted: CashUncounted | null;
  hours: HourSales[];
  // The stretch with the most movement («16 a 19 h»).
  busiest: string;
}

// The methods whose money is counted at the close; the customer account is not (it is owed).
export const countedMethods: PaymentMethodId[] = ["cash", "mp", "transfer", "debit", "credit"];

// GET /api/sales/sales: the day shown first (today) and what the screen needs besides.
export interface SalesData {
  day: SalesDay;
  // The date today (the calendar of «Ver otro día» and the paper sales count back from it).
  today: string;
  // Who uses the app now: the one who opens or closes the cash register.
  user: string;
  // The time now, as the shop's clock says it.
  now: string;
  // What «Abrir la caja» proposes: now and the change of the last opening (RF-VE-13).
  openingSample: CashOpening;
  customers: Customer[];
  // RF-VE-05: paper sales are loaded up to this many days back (Administración).
  paperDays: number;
  // RF-VE-07: the step of each unit, for the quantities returned.
  unitSteps: Record<SaleUnit, number>;
  // RF-GE-08: how much of the month's AI cap is used (the notebook page's photo).
  spend: AiSpend;
}

// RF-VE-16: a product like what a line says, to pick it with one tap.
// unit, content: what it is sold by (RF-VE-18); without them, units.
export interface NotebookOption extends SoldBy {
  id: string;
  name: string;
  brand: string;
  supplier: string;
  // With its last markup; null: never sold.
  price: number | null;
  isDiscontinued: boolean;
}

// RF-VE-16, RF-VE-17: how the product of a line was chosen: by its likeness, or because a person picked it last time.
export type NotebookMatch = "likely" | "remembered";

// RF-VE-05: one line of the notebook page as it was read, linked to the catalog and the customers when it
// names one of them (null: the seller picks it).
// unit, content: of its product.
export interface NotebookLine extends SoldBy {
  // How it was written on the page; «?» marks what could not be read.
  written: string;
  productId: string | null;
  // Its name; as it was read, without one.
  product: string;
  // null: none was chosen.
  match: NotebookMatch | null;
  // Several alike and none chosen: the ones to pick from, the most alike first.
  options: NotebookOption[];
  // RF-VE-17: the product as it was read, to remember what is picked for it; null: it holds the customer's name.
  noted: string | null;
  quantity: string;
  // null: the price could not be read.
  price: number | null;
  paymentMethod: PaymentMethodId;
  customerId: string | null;
}

// The notebook page read: its day (null: not written or out of reach) and its sales.
export interface NotebookPage {
  head: string;
  day: string | null;
  lines: NotebookLine[];
}

// The answer of reading a notebook page (POST /api/sales/readNotebook): the reading to confirm or discard.
export type ReadNotebook = NotebookPage & { readingId: string | null };

export type VoidSale = InferOutput<typeof voidSaleSchema>;
export type ReturnSale = InferOutput<typeof returnSaleSchema>;
export type ChangeOpening = InferOutput<typeof changeOpeningSchema>;
export type OpenCash = InferOutput<typeof openCashSchema>;
export type CloseCash = InferOutput<typeof closeCashSchema>;
export type PaperSales = InferOutput<typeof paperSalesSchema>;
export type PaperSaleInput = PaperSales["sales"][number];

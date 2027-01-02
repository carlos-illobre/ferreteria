// What Clientes and Cliente exchange with the backend (CU-14). Amounts in pesos, percentages 0–100.
import type { InferOutput } from "valibot";
import type { InvoiceType, PriceFacts, Product, SoldBy } from "../sell/types";
import type { accountPaymentMethods, chargeAccountSchema, customerSchema } from "./schemas";

// What the seller types for a customer (RF-CC-01): only the name is required.
export interface CustomerFields {
  name: string;
  description: string;
  // Only to recognise the customer in the lists; null without one.
  logoUrl: string | null;
  invoiceType: InvoiceType;
  // Only with invoice A.
  cuit: string | null;
  canUseAccount: boolean;
}

// A customer as the list shows it.
export interface CustomerSummary extends CustomerFields {
  id: string;
  initials: string;
  isBlocked: boolean;
  // What the customer owes at today's prices (RF-CC-04).
  debt: number;
  // «Hoy», «Hace 3 días».
  lastPurchase: string;
  // Days since the customer last paid, while owing; null when it does not matter.
  daysWithoutPaying: number | null;
}

// A product the customer took on account: stored as product and quantity, not as money (RF-CC-04). In the unit it was sold in
// (RF-VE-18).
export interface AccountLine extends SoldBy {
  // The day of the purchase («11/12»); the lines of one day are one purchase.
  date: string;
  productId: string;
  quantity: number;
  // The unit price the day it was taken.
  takenPrice: number;
  // The markup of that sale.
  markup: number;
  // The supplier's discount of that sale, in %, accepted in Vender (RF-PR-08): it stays; null: the product's own.
  discount: number | null;
  // A sale with a manual price: that price and how much the cost rose since (RF-CC-04 [OK]).
  manualPrice: number | null;
  costRise: number;
}

export interface AccountPayment {
  date: string;
  amount: number;
  method: AccountPaymentMethod;
  // What it paid off («Compras del mes anterior»).
  covered: string;
}

export interface CustomerAccount {
  customer: CustomerSummary;
  // Oldest last.
  lines: AccountLine[];
  // Newest first.
  payments: AccountPayment[];
  // Of a purchase paid in part (RF-CC-05): how much of it is already paid, by date.
  paidInPart: Record<string, number>;
  blockedSince: string | null;
}

// What a debt is figured from (RF-CC-04, RF-CC-05): the lines and what was paid of each purchase.
export type AccountOwed = Pick<CustomerAccount, "lines" | "paidInPart">;

// The ways a customer pays the account.
export type AccountPaymentMethod = (typeof accountPaymentMethods)[number];

// What a line's price at today's list needs of its product, and what the screen shows of it (RF-CC-04): on the
// phone, its photo beside each line (the thumbnail, ADR-0026 §1).
export type AccountProduct = PriceFacts & Pick<Product, "name" | "supplier" | "unit" | "photoUrl">;

export interface MonthCollected {
  // «Dic».
  month: string;
  amount: number;
}

// GET /api/customers/customers: every customer, and what the accounts collected in the last six months.
export interface CustomersData {
  customers: CustomerSummary[];
  collected: MonthCollected[];
}

// GET /api/customers/customer/<id>: one account with the products of its lines; null when there is no such customer.
export interface CustomerData {
  account: CustomerAccount;
  products: AccountProduct[];
  // Today, as the accounts write their dates («11/12»): a block starts today.
  today: string;
}

// What the client sends for a customer: its fields with the logo as an uploaded file.
export type CustomerSent = InferOutput<typeof customerSchema>;
export type ChargeAccount = InferOutput<typeof chargeAccountSchema>;

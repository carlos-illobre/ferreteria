// RF-VE-09: what the cash register should hold, by payment method.
import { sumBy } from "../arrays/sumBy";
import type { PaymentMethodId } from "../sell/types";
import type { DaySale } from "./types";

const DIGITAL: PaymentMethodId[] = ["mp", "transfer", "debit", "credit"];

// A sale counts for what was charged minus what its returns gave back (RF-VE-08).
const sum = (sales: DaySale[]): number => sumBy(sales, (sale) => sale.total - sale.returned);

// Voided sales count for nothing.
const live = (sales: DaySale[]): DaySale[] => sales.filter((sale) => !sale.voidNote);

export const soldTotal = (sales: DaySale[]): number => sum(live(sales));

export const soldWith = (sales: DaySale[], method: PaymentMethodId): number =>
  sum(live(sales).filter((sale) => sale.paymentMethod === method));

export const soldDigital = (sales: DaySale[]): number =>
  sum(live(sales).filter((sale) => DIGITAL.includes(sale.paymentMethod)));

// What should be in each method: what was charged with it, and the cash also the opening change.
export const expectedWith = (sales: DaySale[], method: PaymentMethodId, change: number): number =>
  soldWith(sales, method) + (method === "cash" ? change : 0);

// «Tendría que haber»: what was charged (the customer account is owed, not charged) plus the change.
export const expectedTotal = (sales: DaySale[], change: number): number =>
  soldTotal(sales) - soldWith(sales, "account") + change;

export const isDigital = (method: PaymentMethodId): boolean => DIGITAL.includes(method);

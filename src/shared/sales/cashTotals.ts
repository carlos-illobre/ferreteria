// RF-VE-09, RF-VE-12: what a day sold, and what its cash register should hold, by payment method. They differ when money
// moves on another day than its sale: a sale counts for what it is now on its own day; money, on the day it moves.
import { sumBy } from "../arrays/sumBy";
import type { PaymentMethodId } from "../sell/types";
import { countedMethods, type DaySale, type MethodAmount, type SalesDay } from "./types";

const DIGITAL: PaymentMethodId[] = ["mp", "transfer", "debit", "credit"];

type CashDay = Pick<SalesDay, "sales" | "moves">;

// A sale counts for what was charged minus what its returns gave back (RF-VE-08).
const sum = (sales: DaySale[]): number => sumBy(sales, (sale) => sale.total - sale.returned);

// Voided sales count for nothing.
const live = (sales: DaySale[]): DaySale[] => sales.filter((sale) => !sale.voidNote);

const moved = (moves: MethodAmount[], method: PaymentMethodId): number =>
  sumBy(
    moves.filter(({ paymentMethod }) => paymentMethod === method),
    ({ amount }) => amount,
  );

export const soldTotal = (sales: DaySale[]): number => sum(live(sales));

export const soldWith = (sales: DaySale[], method: PaymentMethodId): number =>
  sum(live(sales).filter((sale) => sale.paymentMethod === method));

export const soldDigital = (sales: DaySale[]): number =>
  sum(live(sales).filter((sale) => DIGITAL.includes(sale.paymentMethod)));

// What the cash of the day got of its own sales with a method.
export const takenWith = (sales: DaySale[], method: PaymentMethodId): number =>
  sumBy(
    sales.filter((sale) => sale.paymentMethod === method),
    (sale) => sale.inCash,
  );

// What should be in each method: what its sales left, what was paid of the accounts, less what was given back, and the cash
// also the opening change. Nobody can count less than nothing.
export const expectedWith = ({ sales, moves }: CashDay, method: PaymentMethodId, change: number): number =>
  Math.max(
    0,
    takenWith(sales, method) +
      moved(moves.paid, method) -
      moved(moves.givenBack, method) +
      (method === "cash" ? change : 0),
  );

// «Tendría que haber»: all the methods that are counted.
export const expectedTotal = (day: CashDay, change: number): number =>
  sumBy(countedMethods, (method) => expectedWith(day, method, change));

export const isDigital = (method: PaymentMethodId): boolean => DIGITAL.includes(method);

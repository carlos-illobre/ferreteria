// Tests only (ADR-0046, RF-VE-09, RF-VE-08): the cash of each day kept by hand, by means, with its own sums: money is written
// down the day it moves. It uses nothing of the application on purpose.
import { RegisterBook } from "./registerBookFixtures";

export type Means = "cash" | "mp" | "transfer";

export interface CounterSale {
  id: string;
  means: Means;
  price: number;
  left: number;
  isVoided: boolean;
}

export class CashBook {
  // The day it is.
  today = "";
  // The instant it is.
  now = "";
  readonly sales: CounterSale[] = [];
  private readonly days: Record<string, Record<Means, number>> = {};

  readonly registers = new RegisterBook((day, change) => {
    const { cash, mp, transfer } = this.days[day] ?? { cash: 0, mp: 0, transfer: 0 };
    return Math.max(0, cash + change) + Math.max(0, mp) + Math.max(0, transfer);
  });

  move(means: Means, amount: number): void {
    const day = (this.days[this.today] ??= { cash: 0, mp: 0, transfer: 0 });
    day[means] += amount;
  }

  // Nobody can count less than nothing.
  holds(): Record<string, Record<Means, number>> {
    return Object.fromEntries(
      Object.entries(this.days).map(([day, { cash, mp, transfer }]) => [
        day,
        { cash: Math.max(0, cash), mp: Math.max(0, mp), transfer: Math.max(0, transfer) },
      ]),
    );
  }

  sell(sale: Pick<CounterSale, "id" | "means" | "price"> & { quantity: number }): void {
    const { quantity, ...given } = sale;
    this.registers.sale(this.now);
    this.sales.push({ ...given, left: quantity, isVoided: false });
    this.move(sale.means, sale.price * quantity);
  }

  // Whether it can come back: no more than what is left, and not once voided.
  bringBack(sale: CounterSale, quantity: number): boolean {
    if (sale.isVoided || quantity > sale.left) return false;
    sale.left -= quantity;
    this.move(sale.means, -sale.price * quantity);
    return true;
  }

  void(sale: CounterSale): boolean {
    if (sale.isVoided) return false;
    this.bringBack(sale, sale.left);
    sale.isVoided = true;
    return true;
  }
}

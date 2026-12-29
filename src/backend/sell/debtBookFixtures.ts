// Tests only (ADR-0046, RF-CC-04, RF-CC-05, RF-VE-08): a customer's account kept by hand, with its own sums, to compare the
// server with (debtStories.test.ts). It uses nothing of the application on purpose.
import { CashBook, type Means } from "./cashBookFixtures";

export interface BookLine {
  productId: string;
  left: number;
  // By hand: its price and the list of that day. With a markup, in %: null.
  price: number | null;
  listThen: number;
  markup: number;
  // The supplier's discount Vender offered and the person took, in %: it stays.
  accepted: number | null;
}

interface Purchase {
  id: string;
  lines: BookLine[];
  // The price of each line the day it was bought.
  soldAt: number[];
  // What each payment paid of it, the oldest first, less what was given back.
  parts: { means: Means; amount: number }[];
  isDone: boolean;
  isVoided: boolean;
}

const milli = (quantity: number): number => Math.round(quantity * 1000);

export class DebtBook {
  // List prices without VAT, and the discount of the last order of each product, in %.
  readonly list: Record<string, number>;
  readonly discount: Record<string, number> = {};
  // The one of the supplier's last order, whatever product it had.
  offered = 0;
  readonly purchases: Purchase[] = [];
  readonly cash = new CashBook();
  // What each means keeps: paid less given back.
  readonly kept: Record<Means, number> = { cash: 0, mp: 0, transfer: 0 };

  constructor(list: Record<string, number>) {
    this.list = { ...list };
  }

  priceToday({ productId, price, listThen, markup, accepted }: Omit<BookLine, "left">): number {
    const today = this.list[productId] as number;
    if (price !== null) return (price * today) / listThen;
    return today * (1 - (accepted ?? this.discount[productId] ?? 0) / 100) * 1.21 * (1 + markup / 100);
  }

  worth({ lines }: Purchase): number {
    return lines.reduce((sum, line) => sum + line.left * this.priceToday(line), 0);
  }

  paid({ parts }: Purchase): number {
    return parts.reduce((sum, { amount }) => sum + amount, 0);
  }

  owes(purchase: Purchase): number {
    if (purchase.isDone || purchase.isVoided) return 0;
    return Math.max(0, this.worth(purchase) - this.paid(purchase));
  }

  debt(): number {
    return this.purchases.reduce((sum, purchase) => sum + this.owes(purchase), 0);
  }

  buy(id: string, lines: BookLine[]): void {
    const soldAt = lines.map((line) => this.priceToday(line));
    this.purchases.push({ id, lines, soldAt, parts: [], isDone: false, isVoided: false });
  }

  // The oldest first; less than half a peso left is paid.
  pay(amount: number, means: Means): void {
    this.kept[means] += amount;
    this.cash.move(means, amount);
    let left = amount;
    for (const purchase of this.purchases) {
      const owed = this.owes(purchase);
      const paid = Math.min(owed, left);
      left -= paid;
      if (paid > 0) purchase.parts.push({ means, amount: Math.round(paid * 100) / 100 });
      if (paid > 0 && owed - paid < 0.5) purchase.isDone = true;
    }
  }

  // Whether it can come back: no more than what is left.
  bringBack(purchase: Purchase, position: number, quantity: number): boolean {
    const line = purchase.lines[position] as BookLine;
    if (purchase.isVoided || milli(quantity) > milli(line.left)) return false;
    const [paid, before] = [this.paid(purchase), this.firstWorth(purchase)];
    line.left = milli(line.left - quantity) / 1000;
    // Paid in full, the share of what was paid; owed in part, what was paid above what is left, at today's price.
    const share = paid * (1 - this.firstWorth(purchase) / before);
    this.giveBack(purchase, purchase.isDone ? share : paid - this.worth(purchase));
    this.settle(purchase);
    return true;
  }

  // Whether it can be voided: all that was paid is given back.
  void(purchase: Purchase): boolean {
    if (purchase.isVoided) return false;
    this.giveBack(purchase, this.paid(purchase));
    purchase.isVoided = true;
    return true;
  }

  private settle(purchase: Purchase): void {
    if (this.paid(purchase) > 0 && this.owes(purchase) < 0.5) purchase.isDone = true;
  }

  // What is left of it at the prices of the day it was bought.
  private firstWorth({ lines, soldAt }: Purchase): number {
    return lines.reduce((sum, line, index) => sum + line.left * (soldAt[index] as number), 0);
  }

  // From the last payment back; less than half a peso is nothing.
  private giveBack(purchase: Purchase, amount: number): void {
    if (amount < 0.5) return;
    let left = amount;
    for (const part of [...purchase.parts].reverse()) {
      const back = Math.min(left, part.amount);
      left -= back;
      part.amount -= back;
      this.kept[part.means] -= back;
      this.cash.move(part.means, -back);
    }
  }
}

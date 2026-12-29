// Tests only (ADR-0046, RF-CC-04, RF-CC-05, RF-VE-08): a customer's account kept by hand, with its own sums, to compare the
// server with (debtStories.test.ts). It uses nothing of the application on purpose.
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
  paid: number;
  isDone: boolean;
}

const milli = (quantity: number): number => Math.round(quantity * 1000);

export class DebtBook {
  // List prices without VAT, and the discount of the last order of each product, in %.
  readonly list: Record<string, number>;
  readonly discount: Record<string, number> = {};
  // The one of the supplier's last order, whatever product it had.
  offered = 0;
  readonly purchases: Purchase[] = [];

  constructor(list: Record<string, number>) {
    this.list = { ...list };
  }

  priceToday({ productId, price, listThen, markup, accepted }: Omit<BookLine, "left">): number {
    const today = this.list[productId] as number;
    if (price !== null) return (price * today) / listThen;
    return today * (1 - (accepted ?? this.discount[productId] ?? 0) / 100) * 1.21 * (1 + markup / 100);
  }

  owes({ lines, paid, isDone }: Purchase): number {
    const worth = lines.reduce((sum, line) => sum + line.left * this.priceToday(line), 0);
    return isDone ? 0 : Math.max(0, worth - paid);
  }

  debt(): number {
    return this.purchases.reduce((sum, purchase) => sum + this.owes(purchase), 0);
  }

  buy(id: string, lines: BookLine[]): void {
    this.purchases.push({ id, lines, paid: 0, isDone: false });
  }

  // The oldest first; less than half a peso left is paid.
  pay(amount: number): void {
    let left = amount;
    for (const purchase of this.purchases) {
      const owed = this.owes(purchase);
      const paid = Math.min(owed, left);
      left -= paid;
      purchase.paid += Math.round(paid * 100) / 100;
      if (paid > 0 && owed - paid < 0.5) purchase.isDone = true;
    }
  }

  // Whether it can come back: no more than what is left.
  bringBack(purchase: Purchase, position: number, quantity: number): boolean {
    const line = purchase.lines[position] as BookLine;
    if (milli(quantity) > milli(line.left)) return false;
    line.left = milli(line.left - quantity) / 1000;
    if (purchase.paid > 0 && this.owes(purchase) < 0.5) purchase.isDone = true;
    return true;
  }
}

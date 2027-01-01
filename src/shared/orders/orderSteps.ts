// RF-CO-05: the order's discounts one by one, with the total each one leaves; without amounts while a product has
// discounts of its own, which would not add up to the total.
import { orderTotals } from "./orderTotals";
import type { Order } from "./types";

export interface OrderStep {
  percent: number;
  net: number | null;
}

export const orderSteps = ({ lines, discounts }: Pick<Order, "lines" | "discounts">): OrderStep[] => {
  const isWhole = lines.length > 0 && lines.every((line) => line.discounts === null);
  return discounts.map((step, position) => ({
    percent: step / 100,
    net: isWhole ? orderTotals({ lines, discounts: discounts.slice(0, position + 1) }).net : null,
  }));
};

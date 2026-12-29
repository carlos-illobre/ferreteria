// RF-VE-08: whether what is given back is what the window said, means by means (to the cent: they are worked out apart).
import { sumBy } from "../arrays/sumBy";
import { accountPaymentMethods } from "../customers/schemas";
import type { PaidPart } from "./types";

type Money = Pick<PaidPart, "method" | "amount">[];

export const isSameMoney = (one: Money, other: Money): boolean =>
  accountPaymentMethods.every((method) => {
    const of = (money: Money): number =>
      sumBy(
        money.filter((part) => part.method === method),
        ({ amount }) => amount,
      );
    return Math.abs(of(one) - of(other)) < 0.015;
  });

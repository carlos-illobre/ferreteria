// Tests only (ADR-0046, RF-VE-08, RF-VE-09): what happens at the counter between the steps of an account's story: a sale paid
// at once, returned in part or voided, that day or a later one.
import { expect } from "vitest";
import type { CashBook } from "./cashBookFixtures";
import type { DebtShop } from "./debtShopFixtures";

export interface CounterStory {
  shop: DebtShop;
  cash: CashBook;
  pick: <T>(from: readonly T[]) => T;
}

type Step = (story: CounterStory) => Promise<string>;

const sells: Step = async ({ shop, cash, pick }) => {
  const sold = { means: pick(["cash", "mp", "transfer"] as const), price: 3000, quantity: pick([1, 2, 5]) };
  cash.sell({ ...sold, id: await shop.sellAtCounter(sold) });
  return `sells ${JSON.stringify(sold)}`;
};

const returns: Step = async ({ shop, cash, pick }) => {
  if (!cash.sales.length) return "no sale to return";
  const [sale, quantity] = [pick(cash.sales), pick([1, 2])];
  const { status } = await shop.bringBack(sale.id, 0, quantity);
  expect(status).toBe(cash.bringBack(sale, quantity) ? 200 : 409);
  return `returns ${quantity} of ${sale.id}: ${status}`;
};

const voids: Step = async ({ shop, cash, pick }) => {
  if (!cash.sales.length) return "no sale to void";
  const sale = pick(cash.sales);
  const { status } = await shop.voidSale(sale.id);
  expect(status).toBe(cash.void(sale) ? 200 : 409);
  return `voids at the counter ${sale.id}: ${status}`;
};

export const counterSteps: Step[] = [sells, returns, voids];

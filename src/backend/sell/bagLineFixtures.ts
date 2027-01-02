// Tests only (ADR-0046): a line of the bag of saleUnitFixtures, as a device prices it in its unit (RF-VE-18).
import { bag } from "@backend/app/saleUnitFixtures";
import { lineUnitPrice } from "@shared/sell/lineUnitPrice";
import { listPrices } from "@shared/sell/listPrices";
import type { ChargeLine } from "@shared/sell/types";

export const bagLine = (given: Partial<ChargeLine>, content: number | null = null): ChargeLine => {
  const facts = { id: bag, listIncludesVat: false, vatRate: 21, lastOrderDiscount: null };
  const intent = { productId: bag, quantity: 1, markup: 100, manualPrice: null, supplierDiscount: null };
  const one = { ...intent, ...given };
  // With a markup or a price by hand, it always has one.
  return { ...one, unitPrice: lineUnitPrice(one, { ...facts, ...listPrices(50_000, content) }) as number };
};

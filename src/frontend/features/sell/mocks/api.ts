// The mock backend (ADR-0046): what api.ts exports, answered in memory for pnpm dev, the previews, the visual
// tests and the stores' tests. The products are the device's catalog (domain/DeviceCatalog, its own mocks).
import { mockDelay } from "@lib/dev/mockDelay";
import { customers } from "@domain/mocks/customers";
import { pricingSettings } from "@domain/mocks/pricingSettings";
import type { ChargeDone, ChargeSale, CheckPrices, PriceCheck } from "@shared/sell/types";
import type { SellData } from "../sellData";
import { paymentMethods } from "./paymentMethods";
import { saleWithFourLines } from "./saleWithFourLines";

// The sale in progress and what it needs to price and charge it; the manual prices come with the products.
export const getSellData = async (): Promise<SellData> => ({
  sale: saleWithFourLines,
  customers,
  paymentMethods,
  settings: pricingSettings,
  manualPrices: {},
});

// RF-PR-13: checking the prices takes a moment; the invented ones never change.
export const checkPrices: (check: CheckPrices) => Promise<PriceCheck> = async () => {
  await mockDelay(900);
  return { newPrices: [], approval: "approved" };
};

// CU-09 step 5: the backend records the sale and takes out the stock.
export const saveCharge: (sale: ChargeSale, key: string) => Promise<ChargeDone> = async () => ({
  saleId: "s1",
  total: 0,
});

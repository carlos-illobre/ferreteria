import { devCase } from "@lib/dev/devCase";
import { customers } from "@domain/mocks/customers";
import { pricingSettings } from "@domain/mocks/pricingSettings";
import { products } from "@domain/mocks/products";
import type { Customer, PaymentMethod, PricingSettings, Product, Sale } from "@shared/sell/types";
import { chargedSale } from "./mocks/chargedSale";
import { emptySale } from "./mocks/emptySale";
import { paymentMethods } from "./mocks/paymentMethods";
import { saleWithFourLines } from "./mocks/saleWithFourLines";
import { saleWithManualPrice } from "./mocks/saleWithManualPrice";

export interface SellData {
  sale: Sale;
  products: Product[];
  customers: Customer[];
  paymentMethods: PaymentMethod[];
  settings: PricingSettings;
}

// ?case= (development only) picks the sale of each case of the mockup's «Estados» panel.
const cases: Record<string, Sale> = { manual: saleWithManualPrice, empty: emptySale, done: chargedSale };

// Mock data until the backend exists: the sale in progress and what it needs to price and charge it.
export const getSellData = async (): Promise<SellData> => ({
  sale: cases[devCase() ?? ""] ?? saleWithFourLines,
  products,
  customers,
  paymentMethods,
  settings: pricingSettings,
});

// Charging takes a moment (the backend records the sale and discounts the stock, CU-09 step 5).
export const saveCharge = async (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 900));

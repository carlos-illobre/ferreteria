// The mock backend (ADR-0046): api.ts re-exports it until its slice connects it, with these same exports.
import { mockDelay } from "@lib/dev/mockDelay";
import type { CameraSample } from "@domain/CameraSample/CameraSample";
import { productSample, scanSample } from "@domain/mocks/cameraSample";
import { customers } from "@domain/mocks/customers";
import { linkedPhoneOwner } from "@domain/mocks/linkedPhoneOwner";
import { pricingSettings } from "@domain/mocks/pricingSettings";
import { products } from "@domain/mocks/products";
import type { Customer, PaymentMethod, PricingSettings, Product, Sale } from "@shared/sell/types";
import { paymentMethods } from "./paymentMethods";
import { saleWithFourLines } from "./saleWithFourLines";

export interface SellData {
  sale: Sale;
  products: Product[];
  customers: Customer[];
  paymentMethods: PaymentMethod[];
  settings: PricingSettings;
  // Who the phone linked to this computer belongs to (RF-US-06); null without one.
  phoneOwner: string | null;
}

// Mock data until the backend exists: the sale in progress and what it needs to price and charge it.
export const getSellData = async (): Promise<SellData> => ({
  sale: saleWithFourLines,
  products,
  customers,
  paymentMethods,
  settings: pricingSettings,
  phoneOwner: linkedPhoneOwner,
});

// The simulated camera until the real one: scanning reads the code of the disc (p5).
export const getScanSample = (all: Product[]): CameraSample =>
  scanSample(all.find(({ id }) => id === "p5") as Product);

// Updating a product's barcode reads a new code; its photo, the product itself.
export const getProductSample = (product: Product): CameraSample => productSample(product);

// The backend stores the product's new barcode or photo.
export const saveProduct = async (product: Product): Promise<Product> => product;

// Charging takes a moment (the backend records the sale and discounts the stock, CU-09 step 5).
export const saveCharge = async (): Promise<void> => mockDelay(900);

// RF-US-07: «Agregar a la venta» from another screen opens Vender with ?add=<product id>; the product
// goes to the sale once, and the address loses the parameter.
export const takeProductToAdd = (): string | null => {
  const url = new URL(window.location.href);
  const id = url.searchParams.get("add");
  if (id === null) return null;
  url.searchParams.delete("add");
  history.replaceState(history.state, "", url);
  return id;
};

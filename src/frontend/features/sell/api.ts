import { devCase } from "@lib/dev/devCase";
import type { CameraSample } from "@domain/CameraSample/CameraSample";
import { cameraSample } from "@domain/mocks/cameraSample";
import { customers } from "@domain/mocks/customers";
import { linkedPhoneOwner } from "@domain/mocks/linkedPhoneOwner";
import { pricingSettings } from "@domain/mocks/pricingSettings";
import { products } from "@domain/mocks/products";
import { unknownBarcode } from "@domain/mocks/unknownBarcode";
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
  // Who the phone linked to this computer belongs to (RF-US-06); null without one.
  phoneOwner: string | null;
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
  phoneOwner: linkedPhoneOwner,
});

// The simulated camera until the real one: scanning reads the disc of the mockup (p5), or, with
// ?code=unknown (the «Escaneo» state of the mockup), a code no product has.
export const getScanSample = (all: Product[]): CameraSample => {
  const disc = all.find(({ id }) => id === "p5") as Product;
  return cameraSample(disc, devCase("code") === "unknown" ? unknownBarcode : undefined);
};

// Updating a product's barcode reads a new code; its photo, the product itself.
export const getProductSample = (product: Product): CameraSample => cameraSample(product, unknownBarcode);

// The backend stores the product's new barcode or photo.
export const saveProduct = async (product: Product): Promise<Product> => product;

// Charging takes a moment (the backend records the sale and discounts the stock, CU-09 step 5).
export const saveCharge = async (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 900));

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

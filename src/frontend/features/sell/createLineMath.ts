// CU-09
// What each line of the sale is worth, with the rules of shared/sell. Products change (a new photo or
// barcode, a sync of the device's catalog), so each line reads the current one.
import { computed, type ReadonlySignal } from "@preact/signals";
import { lineUnitPrice } from "@shared/sell/lineUnitPrice";
import { manualPriceDeviation } from "@shared/sell/manualPriceDeviation";
import { priceFromCost } from "@shared/sell/priceFromCost";
import type { ManualPriceRecord, PricingSettings, Product, SaleLine } from "@shared/sell/types";

export interface LineMath {
  productOf: (line: SaleLine) => Product;
  // null while the line has no price yet (RF-PR-03).
  unitPrice: (line: SaleLine) => number | null;
  // The cost with VAT, to check the calculation (lineamientos «Cobrar»).
  costOf: (line: SaleLine) => number;
  // How far a manual price is from the suggested one, when beyond the threshold (RF-PR-10).
  deviationOf: (line: SaleLine) => number;
}

export interface LineMathFacts {
  products: ReadonlySignal<Product[]>;
  settings: PricingSettings;
  // RF-PR-05: the last price typed by hand of each product, which the server brings with Vender.
  manualPrices: Record<string, ManualPriceRecord>;
}

export const createLineMath = ({ products, settings, manualPrices }: LineMathFacts): LineMath => {
  const byId = computed(
    () =>
      new Map(
        products.value.map((product) => [
          product.id,
          { ...product, lastManualPrice: manualPrices[product.id] ?? product.lastManualPrice },
        ]),
      ),
  );
  const productOf = (line: SaleLine): Product => byId.value.get(line.productId) as Product;
  return {
    productOf,
    unitPrice: (line) => lineUnitPrice(line, productOf(line)),
    costOf: (line) => priceFromCost(productOf(line), null, line.supplierDiscount).withVat,
    deviationOf: (line) => {
      const suggested = priceFromCost(productOf(line), line.markup, line.supplierDiscount).unitPrice;
      return line.manualPrice === null || suggested === null
        ? 0
        : manualPriceDeviation(line.manualPrice, suggested, settings.manualPriceThreshold);
    },
  };
};

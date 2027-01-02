// CU-09
// What each line of the sale is worth, with the rules of shared/sell. Products change (a new photo or
// barcode, a sync of the device's catalog), so each line reads the current one.
import { computed, type ReadonlySignal } from "@preact/signals";
import { lineUnitPrice } from "@shared/sell/lineUnitPrice";
import { manualPriceIn } from "@shared/sell/manualPriceIn";
import { manualPriceDeviation } from "@shared/sell/manualPriceDeviation";
import { priceFromCost } from "@shared/sell/priceFromCost";
import { vatByRate, type VatOfRate } from "@shared/sell/vatWithin";
import type { ManualPriceRecord, PricingSettings, Product, SaleLine } from "@shared/sell/types";

export interface LineMath {
  productOf: (line: SaleLine) => Product;
  // null while the line has no price yet (RF-PR-03).
  unitPrice: (line: SaleLine) => number | null;
  // The cost with VAT, to check the calculation (lineamientos «Cobrar»).
  costOf: (line: SaleLine) => number;
  // RF-PR-15: the VAT inside the sum of the products, by rate; a line without a price has none yet.
  vatOf: (lines: SaleLine[]) => VatOfRate[];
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
        products.value.map((product) => {
          const manual = manualPrices[product.id];
          const lastManualPrice = manual ? manualPriceIn(manual, product) : product.lastManualPrice;
          return [product.id, { ...product, lastManualPrice }];
        }),
      ),
  );
  const productOf = (line: SaleLine): Product => byId.value.get(line.productId) as Product;
  const unitPrice = (line: SaleLine): number | null => lineUnitPrice(line, productOf(line));
  return {
    productOf,
    unitPrice,
    vatOf: (lines) =>
      vatByRate(
        lines.flatMap((line) => {
          const price = unitPrice(line);
          return price === null ? [] : [{ amount: price * line.quantity, rate: productOf(line).vatRate }];
        }),
      ),
    costOf: (line) => priceFromCost(productOf(line), null, line.supplierDiscount).withVat,
    deviationOf: (line) => {
      const suggested = priceFromCost(productOf(line), line.markup, line.supplierDiscount).unitPrice;
      return line.manualPrice === null || suggested === null
        ? 0
        : manualPriceDeviation(line.manualPrice, suggested, settings.manualPriceThreshold);
    },
  };
};

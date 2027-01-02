// CU-14, RF-CC-04: a line sold on account as the account keeps it: the product and quantity, the price it was taken
// at and its markup; sold at a manual price, how much its cost rose since (the cost then against today's,
// both with the supplier's discount the sale's cost has: a later order or invoice price does not move it).
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import type { AccountLine, AccountProduct } from "@shared/customers/types";
import { priceFactsFor } from "@shared/sell/priceFactsFor";
import { priceFromCost } from "@shared/sell/priceFromCost";
import { fromE2 } from "@shared/units/fromE2";
import type { OpenSale, OpenSaleLine } from "./openSales";

// RF-CC-04 [OK]: in percent, not rounded: a large amount comes out to the peso.
const costRiseOf = (line: OpenSaleLine, product: AccountProduct): number => {
  if (!line.isManualPrice || line.unitCostE4 === 0) return 0;
  const today = priceFromCost(priceFactsFor(line.soldBy, product), null, fromE2(line.costDiscountE2)).withVat;
  return (today / (line.unitCostE4 / 10_000) - 1) * 100;
};

export const accountLineOf = (sale: OpenSale, line: OpenSaleLine, product: AccountProduct): AccountLine => {
  const takenPrice = line.unitPriceE4 / 10_000;
  return {
    date: dayMonth(sale.day),
    productId: line.productId,
    quantity: line.quantityMilli / 1000,
    takenPrice,
    markup: (line.markupE2 ?? 0) / 100,
    // Offered and accepted: it stays whatever is ordered later. None: the product's own, as today (RF-PR-08).
    discount: line.isDiscountAccepted ? fromE2(line.costDiscountE2) : null,
    manualPrice: line.isManualPrice ? takenPrice : null,
    costRise: costRiseOf(line, product),
    ...line.soldBy,
  };
};

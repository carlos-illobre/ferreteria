// CU-09
// The sale in progress: four lines, one of them sold by the meter.
import type { Sale } from "@shared/sell/types";

export const saleWithFourLines: Sale = {
  isCharged: false,
  lines: [
    { productId: "p3", quantity: 1, markup: 50, manualPrice: null, supplierDiscount: null },
    { productId: "p7", quantity: 12.5, markup: 200, manualPrice: null, supplierDiscount: null },
    { productId: "p6", quantity: 2, markup: 100, manualPrice: null, supplierDiscount: null },
    { productId: "p2", quantity: 3, markup: 200, manualPrice: null, supplierDiscount: null },
  ],
};

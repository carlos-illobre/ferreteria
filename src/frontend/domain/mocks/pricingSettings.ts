import type { PricingSettings } from "@shared/sell/types";

// The initial values of Administración (docs/ux/maqueta/fb.js and sell.html).
export const pricingSettings: PricingSettings = {
  markups: [300, 200, 100, 50, 25],
  roundMultiple: 1000,
  manualPriceThreshold: 30,
  unitSteps: { m: 0.5, kg: 0.1, l: 0.5 },
  supplierDiscounts: { ERPA: 10, IXNOVA: 8, "3GE": 5 },
};

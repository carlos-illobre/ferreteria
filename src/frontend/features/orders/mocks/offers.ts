import type { Offer } from "@shared/orders/types";

// RF-LP-16: the offers the imported lists bring, by product (docs/ux/maqueta/fb.js FB.products offer).
export const offers: Record<string, Offer> = {
  p2: { price: 1990, until: "15/12" },
};

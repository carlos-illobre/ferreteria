import type { Offer, OrderLine } from "@shared/orders/types";
import type { Product } from "@shared/sell/types";

// A product of the catalog as a line of an order (RF-LP-16: with its list's offer, if any).
export const productLine = (product: Product, quantity: number, offer: Offer | null): OrderLine => ({
  productId: product.id,
  name: product.name,
  code: product.code,
  photoUrl: product.photoUrl,
  icon: null,
  listPrice: product.listPrice,
  offer,
  quantity,
  discount: null,
  received: null,
});

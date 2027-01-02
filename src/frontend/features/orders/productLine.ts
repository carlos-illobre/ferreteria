// CU-12
// A product of the catalog as a line of an order (RF-LP-16: with its list's offer, if any).
import type { Offer, OrderLine } from "@shared/orders/types";
import { listedPriceOf } from "@shared/sell/listedPriceOf";
import type { Product } from "@shared/sell/types";

export const productLine = (product: Product, quantity: number, offer: Offer | null): OrderLine => ({
  productId: product.id,
  name: product.name,
  code: product.code,
  photoUrl: product.photoUrl,
  icon: null,
  listPrice: listedPriceOf(product),
  listIncludesVat: product.listIncludesVat,
  vatRate: product.vatRate,
  offer,
  quantity,
  discounts: null,
  discount: null,
  received: null,
});

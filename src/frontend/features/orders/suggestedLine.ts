import type { OrderLine, SuggestedProduct } from "@shared/orders/types";

// RF-IN-07: a suggested product joins the order with the quantity it is missing.
export const suggestedLine = (product: SuggestedProduct): OrderLine => ({
  productId: product.productId,
  name: product.name,
  code: null,
  photoUrl: null,
  icon: "package",
  listPrice: product.listPrice,
  offer: null,
  quantity: product.missing,
  discount: null,
  received: null,
});

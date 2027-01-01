// CU-12
// RF-IN-07: a suggested product joins the order with the quantity it is missing.
import type { OrderLine, SuggestedProduct } from "@shared/orders/types";

export const suggestedLine = (product: SuggestedProduct): OrderLine => ({
  productId: product.productId,
  name: product.name,
  code: null,
  photoUrl: null,
  icon: "package",
  listPrice: product.listPrice,
  offer: null,
  quantity: product.missing,
  discounts: null,
  discount: null,
  received: null,
});

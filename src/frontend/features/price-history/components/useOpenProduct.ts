// CU-04 RF-US-22
// A product of the catalog opens its screen, for whoever may see the products: what opens it, or null.
import { useNavigate } from "@lib/router/useNavigate";
import { canDo } from "@domain/Access/canDo";
import type { PriceChange } from "@shared/lists/types";

export const useOpenProduct = (): ((change: PriceChange) => (() => void) | null) => {
  const navigate = useNavigate();
  const canOpen = canDo("products.view");
  return ({ productId }) => (productId && canOpen ? () => navigate(`/product/${productId}`) : null);
};

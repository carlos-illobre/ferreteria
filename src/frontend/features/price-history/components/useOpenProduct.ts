// CU-04
// A product of the catalog opens its screen.
import { useNavigate } from "@lib/router/useNavigate";
import type { PriceChange } from "@shared/lists/types";

export const useOpenProduct = (): ((change: PriceChange) => void) => {
  const navigate = useNavigate();
  return (change) => {
    if (change.productId) navigate(`/product/${change.productId}`);
  };
};

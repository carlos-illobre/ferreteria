import { useNavigate } from "@lib/motion/useNavigate";
import type { PriceChange } from "@shared/lists/types";

// A product of the catalog opens its screen.
export const useOpenProduct = (): ((change: PriceChange) => void) => {
  const navigate = useNavigate();
  return (change) => {
    if (change.productId) navigate(`/product/${change.productId}`);
  };
};

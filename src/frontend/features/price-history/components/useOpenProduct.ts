import { useNavigate } from "@lib/motion/useNavigate";
import type { PriceChange } from "@shared/lists/types";

// A product of the catalog opens its screen: its name flies to the title, as from Productos.
export const useOpenProduct = (): ((change: PriceChange, from: Element) => void) => {
  const navigate = useNavigate();
  return (change, from) => {
    if (!change.productId) return;
    navigate(`/product/${change.productId}`, {
      from: () => from.querySelector("[data-change-name]"),
      to: () => document.querySelector("[data-screen-title]"),
    });
  };
};

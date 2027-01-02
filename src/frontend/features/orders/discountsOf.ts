// CU-12 RF-CO-05
// Some discounts, as an order or a line has them: each one, and the single one they are worth.
import { chainE2, type DiscountChain } from "@shared/orders/discountChain";

export const discountsOf = (chain: DiscountChain): { discounts: DiscountChain; discount: number } => ({
  discounts: chain,
  discount: chainE2(chain) / 100,
});

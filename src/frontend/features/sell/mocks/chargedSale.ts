import type { Sale } from "@shared/sell/types";
import { saleWithFourLines } from "./saleWithFourLines";

// Case «done»: the sale was just charged.
export const chargedSale: Sale = { ...saleWithFourLines, isCharged: true };

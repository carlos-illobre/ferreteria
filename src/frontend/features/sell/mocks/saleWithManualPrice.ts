import type { Sale } from "@shared/sell/types";
import { saleWithFourLines } from "./saleWithFourLines";

// Case «manual»: the tape goes at a manual price far below the suggested one (RF-PR-10).
export const saleWithManualPrice: Sale = {
  isCharged: false,
  lines: saleWithFourLines.lines.map((line) =>
    line.productId === "p2" ? { ...line, manualPrice: 2000 } : line,
  ),
};

// es-AR percent with a decimal comma: 12.5 → «12,5 %». The sign is the caller's («+ 4,8 %», «−77 %»).
// shared/lists/changeText.ts keeps its own (shared cannot import lib).
import { formatDecimal } from "./formatDecimal";

export interface FormatPercentOptions {
  // Fixed decimals («39,6 %», «+ 4,8 %»); by default as many as the number has («12,5 %», «21 %»).
  decimals?: number;
  // «62%» with no space: progress figures and markup buttons (count «62%», MarkupPicker
  // «30%»); everywhere else it says «21 %».
  isTight?: boolean;
}

export const formatPercent = (
  value: number,
  { decimals, isTight = false }: FormatPercentOptions = {},
): string =>
  `${decimals === undefined ? formatDecimal(value) : value.toFixed(decimals).replace(".", ",")}${isTight ? "" : " "}%`;

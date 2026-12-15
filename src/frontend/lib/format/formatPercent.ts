import { formatDecimal } from "./formatDecimal";

export interface FormatPercentOptions {
  // Fixed decimals («39,6 %», «+ 4,8 %»); by default as many as the number has («12,5 %», «21 %»).
  decimals?: number;
  // «62%» with no space: the mockup's progress figures and markup buttons (count «62%», MarkupPicker
  // «30%»); everywhere else it says «21 %».
  isTight?: boolean;
}

// es-AR percent with a decimal comma: 12.5 → «12,5 %». The sign is the caller's («+ 4,8 %», «−77 %»).
// Replaces the inline `${n} %` (which wrote «12.5 %» for a decimal markup) in sell, customers, product,
// orders, domain/PriceFormula, domain/ProductDetail; reports/components/BusinessBoxes.tsx (toFixed(1));
// and the tight `${n}%` of count/components/PhoneProgress.tsx, sell/components/LineMarkup.tsx and
// domain/MarkupPicker. shared/lists/changeText.ts keeps its own (shared cannot import lib).
export const formatPercent = (
  value: number,
  { decimals, isTight = false }: FormatPercentOptions = {},
): string =>
  `${decimals === undefined ? formatDecimal(value) : value.toFixed(decimals).replace(".", ",")}${isTight ? "" : " "}%`;

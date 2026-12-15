// A typed number with a decimal comma (or point): «1,5» → 1.5; empty or not a number → null.
// Replaces the parsers of features/count/createCount.ts (quantityOf), domain/StockPlace/StockPlaceDialog.tsx
// (minOf), features/orders/components/LineSheet.tsx and PercentInput.tsx (`?? 0` there).
export const parseDecimal = (text: string): number | null => {
  const value = Number.parseFloat(text.replace(",", "."));
  return Number.isNaN(value) ? null : value;
};

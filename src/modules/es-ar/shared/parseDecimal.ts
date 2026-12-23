// A typed number with a decimal comma (or point): «1,5» → 1.5; empty or not a number → null.
export const parseDecimal = (text: string): number | null => {
  const value = Number.parseFloat(text.replace(",", "."));
  return Number.isNaN(value) ? null : value;
};

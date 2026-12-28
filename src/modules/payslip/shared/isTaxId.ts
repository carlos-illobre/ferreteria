// RF-RS-09: whether a CUIL or CUIT («27-00000001-4», with or without its dashes) closes with its check digit: the
// first ten digits, each times its weight, plus the last one, are a multiple of 11.
const weights = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2, 1];

export const isTaxId = (text: string): boolean => {
  if (!/^\d{2}-\d{8}-\d$|^\d{11}$/.test(text)) return false;
  const digits = [...text.replaceAll("-", "")].map(Number);
  return weights.reduce((sum, weight, i) => sum + weight * Number(digits[i]), 0) % 11 === 0;
};

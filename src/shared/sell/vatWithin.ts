// RF-PR-15: the VAT inside a price that has it: part of the amount, never added to it.
import { sumBy } from "../arrays/sumBy";

export const vatWithin = (amount: number, rate: number): number => (amount * rate) / (100 + rate);

export interface VatOfRate {
  rate: number;
  vat: number;
}

// Each rate of a sale with the VAT of its own products, the highest first.
export const vatByRate = (lines: { amount: number; rate: number }[]): VatOfRate[] =>
  [...new Set(lines.map(({ rate }) => rate))]
    .sort((a, b) => b - a)
    .map((rate) => {
      const own = lines.filter((line) => line.rate === rate);
      return {
        rate,
        vat: vatWithin(
          sumBy(own, ({ amount }) => amount),
          rate,
        ),
      };
    });

// RF-CO-05: the supplier's discounts, one over what the one before left (10 %, then 5 % of the rest…), each in
// hundredths of a percent; none is an empty chain. Worked out with integers: what is left and its equivalent are exact.
// A chain of one step is the single discount of always, also the 0 and the 100 % that old orders may have.
import { halfUp } from "../units/halfUp";

export type DiscountChain = number[];

export const chainMaxSteps = 10;
// A whole percentage, in hundredths: a step is less than it.
export const WHOLE_E2 = 10_000;

const whole = BigInt(WHOLE_E2);
// What is left of a chain is a whole number of these parts, whatever its steps are.
export const chainParts = whole ** BigInt(chainMaxSteps);

// What is left of the price, out of chainParts.
export const chainLeft = (chain: DiscountChain): bigint =>
  chain.reduce((left, step) => (left * (whole - BigInt(step))) / whole, chainParts);

// What a price is multiplied by.
export const chainFactor = (chain: DiscountChain): number => Number(chainLeft(chain)) / Number(chainParts);

// The single discount it is worth, in hundredths of a percent, half up: 10+5+3 is 17,065 %, 1707.
export const chainE2 = (chain: DiscountChain): number =>
  Number(halfUp((chainParts - chainLeft(chain)) * whole, chainParts));

// A single discount, as the orders before the chains have it.
export const singleChain = (discountE2: number): DiscountChain => (discountE2 === 0 ? [] : [discountE2]);

export const isSameChain = (one: DiscountChain, other: DiscountChain): boolean =>
  one.length === other.length && one.every((step, position) => step === other[position]);

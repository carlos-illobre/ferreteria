// RF-RE-01, ADR-0023: a sum of amounts in pesos, rounded to the peso. Added up with decimals, a sum that ends in exactly
// 50 cents may come out a hair under it and lose its peso: it goes to its ten-thousandths first, the smallest there are.
export const wholePesos = (sum: number): number => Math.round(Math.round(sum * 10_000) / 10_000);

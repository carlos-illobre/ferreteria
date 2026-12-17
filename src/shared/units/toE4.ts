// ADR-0023: an amount (pesos, a parameter's unit) in ten-thousandths, the integer the *_e4 columns keep.
export const toE4 = (value: number): number => Math.round(value * 10_000);

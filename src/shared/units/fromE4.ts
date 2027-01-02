// ADR-0023: an *_e4 column (ten-thousandths) back in its unit.
export const fromE4 = (value: number): number => value / 10_000;

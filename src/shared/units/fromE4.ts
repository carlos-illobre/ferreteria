// ADR-0023: an *_e4 column (ten-thousandths) back in its unit; null stays null.
export const fromE4 = (value: number | null): number | null => (value === null ? null : value / 10_000);

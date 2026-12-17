// ADR-0023: a *_e2 column (hundredths of a percent: markups, VAT, discounts) back in percent; null stays null.
export const fromE2 = (value: number | null): number | null => (value === null ? null : value / 100);

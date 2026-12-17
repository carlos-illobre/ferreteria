// Below zero once rounded to the peso as it is shown: −0,4 shows as «$ 0», without a sign nor the color of a
// negative amount.
export const isNegativeMoney = (value: number): boolean => value < 0 && Math.round(Math.abs(value)) > 0;

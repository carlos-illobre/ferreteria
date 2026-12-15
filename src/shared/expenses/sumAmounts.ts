// The total of a group of costs.
export const sumAmounts = (costs: readonly { amount: number }[]): number =>
  costs.reduce((total, { amount }) => total + amount, 0);

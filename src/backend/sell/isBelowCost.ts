// RF-AN-03: a sale below cost: the unit price under the cost by more than the threshold of Administración (%).
export const isBelowCost = (unitPrice: number, cost: number, threshold: number): boolean =>
  unitPrice < cost * (1 - threshold / 100);

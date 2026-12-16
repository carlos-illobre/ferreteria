// The total to charge for a sale (CU-09, RF-PR-06, RF-PR-11).
export interface ChargeTotal {
  withSurcharge: number;
  total: number;
}

// RF-PR-06, RF-PR-11: the payment surcharge applies to the sum of the lines and only then the total is
// rounded up to the multiple. It is the only rounding of the sale.
export const chargeTotal = (subtotal: number, surcharge: number, roundMultiple: number): ChargeTotal => {
  const withSurcharge = subtotal * (1 + surcharge / 100);
  return { withSurcharge, total: Math.ceil(withSurcharge / roundMultiple) * roundMultiple };
};

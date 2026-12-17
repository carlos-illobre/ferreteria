// The total to charge for a sale (CU-09, RF-PR-06, RF-PR-11, ADR-0023 §2).
export interface ChargeTotal {
  withSurcharge: number;
  total: number;
}

// RF-PR-06, RF-PR-11: the payment surcharge applies to the sum of the lines and only then the total is
// rounded up to the multiple. It is the only rounding of the sale. ADR-0023 §2: in whole cents first, so a
// float a hair above the multiple (1000.0000000001) is not charged a whole multiple more. A multiple of 0
// charges the cents as they are.
export const chargeTotal = (subtotal: number, surcharge: number, roundMultiple: number): ChargeTotal => {
  const withSurcharge = subtotal * (1 + surcharge / 100);
  const cents = Math.round(withSurcharge * 100);
  const multipleCents = Math.round(roundMultiple * 100);
  const total = multipleCents > 0 ? (Math.ceil(cents / multipleCents) * multipleCents) / 100 : cents / 100;
  return { withSurcharge, total };
};

// Cases of the total to charge (RF-PR-06, RF-PR-11).
import { describe, expect, it } from "vitest";
import { chargeTotal } from "./chargeTotal";

describe("chargeTotal", () => {
  it.each([
    {
      name: "RF-PR-06: the total is rounded up to the multiple at the end",
      sale: [1201, 0, 100],
      withSurcharge: 1201,
      total: 1300,
    },
    {
      name: "RF-PR-06: a total already on the multiple stays",
      sale: [1200, 0, 100],
      withSurcharge: 1200,
      total: 1200,
    },
    {
      name: "RF-PR-11: a surcharge applies to the sum before rounding",
      sale: [1000, 10, 50],
      withSurcharge: 1100,
      total: 1100,
    },
    {
      name: "RF-PR-11: a discount of the payment method lowers it",
      sale: [1000, -5, 25],
      withSurcharge: 950,
      total: 950,
    },
  ] as const)("$name", ({ sale: [subtotal, surcharge, multiple], withSurcharge, total }) => {
    expect(chargeTotal(subtotal, surcharge, multiple)).toEqual({ withSurcharge, total });
  });
});

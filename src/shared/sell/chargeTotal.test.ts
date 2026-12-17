// Cases of the total to charge (RF-PR-06, RF-PR-07, RF-PR-11, ADR-0023 §2).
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
    {
      name: "ADR-0023 §2: a float a hair above the multiple is taken to cents first",
      sale: [1000.0000000001, 0, 1000],
      withSurcharge: 1000.0000000001,
      total: 1000,
    },
    {
      name: "RF-PR-07: a multiple of 0 charges the cents as they are",
      sale: [1234.567, 0, 0],
      withSurcharge: 1234.567,
      total: 1234.57,
    },
  ] as const)("$name", ({ sale: [subtotal, surcharge, multiple], withSurcharge, total }) => {
    expect(chargeTotal(subtotal, surcharge, multiple)).toEqual({ withSurcharge, total });
  });
});

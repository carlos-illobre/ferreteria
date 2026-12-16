// Cases of the quantity being returned of a sold line (CU-10, RF-VE-08).
import { describe, expect, it } from "vitest";
import { returnQuantity, type ReturnStep } from "./returnQuantity";

const steps = { m: 0.5, kg: 0.1, l: 1 };

describe("returnQuantity", () => {
  it.each<{ name: string; step: ReturnStep; returned: number }>([
    {
      name: "RF-VE-08: + returns one more step of the unit",
      step: { quantity: 0.2, sold: 1, unit: "kg", direction: 1 },
      returned: 0.3,
    },
    {
      name: "RF-VE-08: never more than was sold",
      step: { quantity: 2, sold: 2, unit: "m", direction: 1 },
      returned: 2,
    },
    {
      name: "RF-VE-08: − down to none",
      step: { quantity: 0, sold: 3, unit: "m", direction: -1 },
      returned: 0,
    },
    {
      name: "RF-VE-08: a product without a unit moves by one",
      step: { quantity: 1, sold: 3, unit: null, direction: 1 },
      returned: 2,
    },
  ])("$name", ({ step, returned }) => {
    expect(returnQuantity(step, steps)).toBe(returned);
  });
});

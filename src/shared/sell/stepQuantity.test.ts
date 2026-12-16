// Cases of moving a sale line's quantity by its unit's step (RF-VE-07).
import { describe, expect, it } from "vitest";
import { stepQuantity, type QuantityStep } from "./stepQuantity";

const steps = { m: 0.5, kg: 0.1, l: 1 };

describe("stepQuantity", () => {
  it.each<{ name: string; step: QuantityStep; quantity: number }>([
    {
      name: "RF-VE-07: + adds the unit's step",
      step: { quantity: 1, unit: "m", direction: 1 },
      quantity: 1.5,
    },
    {
      name: "RF-VE-07: − takes it off, in round values",
      step: { quantity: 0.3, unit: "kg", direction: -1 },
      quantity: 0.2,
    },
    {
      name: "RF-VE-07: never below one step",
      step: { quantity: 0.5, unit: "m", direction: -1 },
      quantity: 0.5,
    },
    {
      name: "RF-VE-07: a product without a unit moves by one",
      step: { quantity: 3, unit: null, direction: 1 },
      quantity: 4,
    },
  ])("$name", ({ step, quantity }) => {
    expect(stepQuantity(step, steps)).toBe(quantity);
  });
});

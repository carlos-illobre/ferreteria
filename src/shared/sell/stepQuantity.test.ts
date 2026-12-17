// Cases of moving a sale line's quantity by its product's step (RF-VE-07, ADR-0029 §1).
import { describe, expect, it } from "vitest";
import { stepQuantity, type QuantityStep } from "./stepQuantity";

const steps = { m: 0.5, kg: 0.1, l: 1 };

describe("stepQuantity", () => {
  it.each<{ name: string; step: QuantityStep; quantity: number }>([
    {
      name: "RF-VE-07: + adds the unit's step",
      step: { quantity: 1, product: { unit: "m", saleStep: null }, direction: 1 },
      quantity: 1.5,
    },
    {
      name: "RF-VE-07: − takes it off, in round values",
      step: { quantity: 0.3, product: { unit: "kg", saleStep: null }, direction: -1 },
      quantity: 0.2,
    },
    {
      name: "RF-VE-07: never below one step",
      step: { quantity: 0.5, product: { unit: "m", saleStep: null }, direction: -1 },
      quantity: 0.5,
    },
    {
      name: "RF-VE-07, ADR-0029 §1: a product with its own step moves by it, not by its unit's",
      step: { quantity: 0.5, product: { unit: "kg", saleStep: 0.25 }, direction: 1 },
      quantity: 0.75,
    },
    {
      name: "RF-VE-07: a product without a unit moves by one",
      step: { quantity: 3, product: { unit: null, saleStep: null }, direction: 1 },
      quantity: 4,
    },
  ])("$name", ({ step, quantity }) => {
    expect(stepQuantity(step, steps)).toBe(quantity);
  });
});

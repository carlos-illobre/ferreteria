// The step a product moves by (RF-VE-07, ADR-0029 §1): its own when it has one, else its unit's from Administración.
import { describe, expect, it } from "vitest";
import { saleStepOf } from "./saleStepOf";

const unitSteps = { m: 0.5, kg: 0.1, l: 1 };

describe("saleStepOf", () => {
  it.each([
    {
      name: "RF-VE-07: a product with its own step moves by it",
      product: { unit: "kg", saleStep: 0.25 },
      step: 0.25,
    },
    {
      name: "RF-VE-07: one without, by its unit's (Administración)",
      product: { unit: "m", saleStep: null },
      step: 0.5,
    },
    {
      name: "RF-VE-07: one without a unit is sold by whole units",
      product: { unit: null, saleStep: null },
      step: null,
    },
  ] as const)("$name", ({ product, step }) => {
    expect(saleStepOf(product, unitSteps)).toBe(step);
  });
});

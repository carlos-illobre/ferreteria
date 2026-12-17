// What the server accepts from Administración (CU-02, RF-CF-02; RF-US-01; RF-RE-03).
import { safeParse } from "valibot";
import { describe, expect, it } from "vitest";
import { addCategorySchema, saveParamsSchema, userEmailSchema } from "./schemas";

describe("saveParamsSchema", () => {
  it.each([
    { name: "CU-02: a value at its minimum", values: { round: 0 }, isValid: true },
    { name: "CU-02: a value below its minimum", values: { round: -0.5 }, isValid: false },
    { name: "CU-02: without a minimum, a negative (a discount)", values: { pay4: -20 }, isValid: true },
    { name: "RF-CF-04: a parameter out of the catalogue", values: { __proto__x: 1 }, isValid: false },
    { name: "RF-CF-04: a value that does not fit its column", values: { aiMax: 1e12 }, isValid: false },
  ])("$name", ({ values, isValid }) => {
    expect(safeParse(saveParamsSchema, { values }).success).toBe(isValid);
  });
});

describe("userEmailSchema", () => {
  it("RF-US-01: an address is compared without spaces nor capitals", () => {
    expect(safeParse(userEmailSchema, { email: " Ana@Example.COM " }).output).toEqual({
      email: "ana@example.com",
    });
  });
});

describe("addCategorySchema", () => {
  it("RF-RE-03: a place past the end of any list is rejected", () => {
    expect(safeParse(addCategorySchema, { name: "Seguros", position: 1001 }).success).toBe(false);
  });
});

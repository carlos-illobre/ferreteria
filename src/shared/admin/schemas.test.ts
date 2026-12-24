// What the server accepts from Administración (CU-02, RF-CF-02; RF-US-01; RF-RE-03).
import { safeParse } from "valibot";
import { describe, expect, it } from "vitest";
import { publicSettings } from "./publicSettings";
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

describe("the public settings' rules", () => {
  it.each([
    ["contactEmail", "", true],
    ["contactEmail", "  ", true],
    ["contactEmail", "consultas@ejemplo.com", true],
    ["contactEmail", "consultas@", false],
    ["issuesRepo", "", true],
    ["issuesRepo", "ferreteria/pedidos", true],
    ["issuesRepo", "dueno-1/lectores_v2.0", true],
    ["issuesRepo", "pedidos", false],
    ["issuesRepo", "dueno/", false],
    ["issuesRepo", "dueno_x/pedidos", false],
    ["issuesRepo", `${"a".repeat(40)}/pedidos`, false],
    // S3 SRV-11: «.» and «..» are no repository, and would change the path of GitHub's API.
    ["issuesRepo", "dueno/..", false],
    ["issuesRepo", "dueno/.", false],
    ["issuesRepo", "dueno/..pedidos", true],
  ] as const)("RF-CF-16 RF-LP-02: %s %j valid: %s", (id, text, isValid) => {
    expect(safeParse(publicSettings[id].schema, text).success).toBe(isValid);
  });
});

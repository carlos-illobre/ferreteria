// RNF-30, ADR-0028 §3: like the security test with the routes, this walks every request schema of src/shared, so a
// new field is covered without writing anything: every text, number and list a client sends is bounded. The walk is
// the request-guard module's unboundedFields (ADR-0054 §2); here, which schemas and the fixed costs' case.
import type { GenericSchema } from "valibot";
import { describe, expect, it } from "vitest";
import { unboundedFields } from "@modules/request-guard/server/unboundedFields";
import { testApp } from "./testApp";

const modules: Record<string, Record<string, unknown>> = import.meta.glob(
  ["../../shared/*/schemas.ts", "../../shared/reading/*Schema.ts", "!../../shared/**/*.test.ts"],
  { eager: true },
);

const schemas = Object.entries(modules).flatMap(([file, exports]) =>
  Object.entries(exports)
    .filter(([, value]) => (value as Partial<GenericSchema>)?.kind === "schema")
    .map(
      ([name, schema]) => [`${file.replace("../../shared/", "")} ${name}`, schema as GenericSchema] as const,
    ),
);

describe("bounded request bodies (RNF-30)", () => {
  it("RNF-30: the walk finds the request schemas", () => {
    expect(schemas.length).toBeGreaterThan(40);
  });

  it.each(schemas)("RNF-30: %s bounds every text, number and list", (name, schema) => {
    expect(unboundedFields(schema, name)).toEqual([]);
  });

  it.each([
    ["an amount of 1e999 (Infinity)", { amount: "1e999" }],
    ["a name of 201 characters", { name: '"' + "x".repeat(201) + '"' }],
  ])("RNF-30: a fixed cost with %s is refused with 400, not a 500", async (_, change) => {
    const fields = {
      category: '"Servicios"',
      name: '"Luz"',
      paidOn: '"2026-12-07"',
      amount: "100",
      ...change,
    };
    const extra = '"isRecurring":false,"receiptName":null,"reading":null';
    const body = `{${Object.entries(fields)
      .map(([key, value]) => `"${key}":${value}`)
      .join(",")},${extra}}`;
    const { request } = await testApp();
    expect((await request("/api/expenses/add", { method: "POST", body })).status).toBe(400);
  });
});

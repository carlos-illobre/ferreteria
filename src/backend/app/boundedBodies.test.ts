// RNF-29, ADR-0028 §3: like the security test with the routes, this walks every request schema of src/shared, so a
// new field is covered without writing anything: every text, number and list a client sends is bounded. A number
// with no upper bound lets 1e999 (Infinity) or 1e300 through and becomes a 500; a text or a list with none can store
// up to the body cap in one row.
import type { GenericSchema } from "valibot";
import { describe, expect, it } from "vitest";
import { testApp } from "./testApp";

interface Node {
  kind: string;
  type: string;
  pipe?: Node[];
  entries?: Record<string, Node>;
  item?: Node;
  wrapped?: Node;
  key?: Node;
  value?: Node;
  options?: Node[];
  requirement?: unknown;
}

const modules: Record<string, Record<string, unknown>> = import.meta.glob(
  ["../../shared/*/schemas.ts", "../../shared/reading/*Schema.ts", "!../../shared/**/*.test.ts"],
  { eager: true },
);

const actionsOf = (schema: Node): Node[] =>
  (schema.pipe ?? []).flatMap((step) =>
    step.kind === "schema" ? (step === schema ? [] : actionsOf(step)) : [step],
  );
const has = (schema: Node, ...types: string[]): boolean =>
  actionsOf(schema).some((action) => types.includes(action.type));
// A pattern bounds a text when nothing in it repeats without limit.
const isBoundedRegex = (schema: Node): boolean =>
  actionsOf(schema).some(
    (action) =>
      action.type === "regex" && !/[+*]|\{\d+,\}/.test(String((action.requirement as RegExp).source)),
  );

const leaves: Record<string, (schema: Node) => boolean> = {
  string: (schema) => has(schema, "max_length", "length", "uuid", "iso_date") || isBoundedRegex(schema),
  number: (schema) => has(schema, "max_value", "lt_value") && has(schema, "min_value", "gt_value"),
  boolean: () => true,
  picklist: () => true,
  literal: () => true,
};

const containers = [
  "object",
  "array",
  "nullable",
  "optional",
  "exact_optional",
  "record",
  "union",
  "variant",
];

const childrenOf = (schema: Node, path: string): [string, Node][] => [
  ...Object.entries(schema.entries ?? {}).map(([name, child]): [string, Node] => [`${path}.${name}`, child]),
  ...[schema.item, schema.wrapped, schema.key, schema.value, ...(schema.options ?? [])]
    .filter((child) => child !== undefined)
    .map((child): [string, Node] => [path, child]),
];

// A list is bounded itself, besides its items.
const ownBound = (schema: Node, path: string): string[] =>
  schema.type === "array" && !has(schema, "max_length", "length") ? [`${path}[]`] : [];

const unbounded = (schema: Node, path: string): string[] => {
  const leaf = leaves[schema.type];
  if (leaf) return leaf(schema) ? [] : [path];
  if (!containers.includes(schema.type)) return [`${path}: ${schema.type}?`];
  return [
    ...ownBound(schema, path),
    ...childrenOf(schema, path).flatMap(([childPath, child]) => unbounded(child, childPath)),
  ];
};

const schemas = Object.entries(modules).flatMap(([file, exports]) =>
  Object.entries(exports)
    .filter(([, value]) => (value as Partial<GenericSchema>)?.kind === "schema")
    .map(([name, schema]) => [`${file.replace("../../shared/", "")} ${name}`, schema as Node] as const),
);

describe("bounded request bodies (RNF-29)", () => {
  it("RNF-29: the walk finds the request schemas", () => {
    expect(schemas.length).toBeGreaterThan(40);
  });

  it.each(schemas)("RNF-29: %s bounds every text, number and list", (name, schema) => {
    expect(unbounded(schema, name)).toEqual([]);
  });

  it.each([
    ["an amount of 1e999 (Infinity)", { amount: "1e999" }],
    ["a name of 201 characters", { name: '"' + "x".repeat(201) + '"' }],
  ])("RNF-29: a fixed cost with %s is refused with 400, not a 500", async (_, change) => {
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

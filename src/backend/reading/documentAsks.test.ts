// ADR-0034 §3: what a provider is asked for has the same fields as the document's Valibot schema, which checks the answer.
import * as v from "valibot";
import { expect, it } from "vitest";
import type { DocumentKind } from "@shared/reading/types";
import { documentAsks, type JsonSchema } from "./documentAsks";
import { documentSchemas } from "./documentSchemas";
import { inventedDocuments } from "./mocks/inventedDocuments";

const kinds = Object.keys(documentAsks) as DocumentKind[];

const propertiesOf = (schema: JsonSchema): Record<string, JsonSchema> =>
  schema.properties as Record<string, JsonSchema>;

const isObject = (value: unknown): value is object => value !== null && typeof value === "object";

// Every object of a document next to the schema it was asked with.
const compared = (schema: JsonSchema, value: unknown): void => {
  if (Array.isArray(value)) return value.forEach((one) => compared(schema.items as JsonSchema, one));
  if (!isObject(value)) return;
  const asked = propertiesOf(schema);
  expect(Object.keys(asked).sort()).toEqual(Object.keys(value).sort());
  expect(schema.required).toEqual(Object.keys(asked));
  for (const [name, one] of Object.entries(value)) compared(asked[name] as JsonSchema, one);
};

// The least it may answer: null wherever it is allowed.
const nothingRead = (schema: JsonSchema): unknown => {
  if (Array.isArray(schema.type)) return null;
  if (schema.type === "array") return [nothingRead(schema.items as JsonSchema)];
  if (schema.type !== "object") return "?";
  return Object.fromEntries(
    Object.entries(propertiesOf(schema)).map(([name, one]) => [name, nothingRead(one)]),
  );
};

it.each(kinds)("ADR-0034 §3: a %s is asked for with the fields its schema checks", (kind) => {
  compared(documentAsks[kind].schema, inventedDocuments[kind]);
});

it.each(kinds)("ADR-0034 §3: what cannot be read of a %s may come as null", (kind) => {
  expect(v.is(documentSchemas[kind], nothingRead(documentAsks[kind].schema))).toBe(true);
});

it("RF-VE-05: the ways to pay offered are the ones the schema takes", () => {
  const { lines } = propertiesOf(documentAsks.notebook.schema);
  const line = propertiesOf(lines?.items as JsonSchema);
  const offered = line["paymentMethod"]?.enum as (string | null)[];
  expect(offered).toHaveLength(7);
  for (const paymentMethod of offered) {
    const page = { day: null, lines: [{ ...inventedDocuments.notebook.lines[0], paymentMethod }] };
    expect(v.is(documentSchemas.notebook, page)).toBe(true);
  }
});

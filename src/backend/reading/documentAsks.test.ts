// ADR-0034 §3: what a provider is asked for has the same fields as the document's Valibot schema, which checks the answer.
import * as v from "valibot";
import { expect, it } from "vitest";
import type { DocumentKind } from "@shared/reading/types";
import { documentAsks, readingRules, type JsonSchema } from "./documentAsks";
import { documentSchemas } from "./documentSchemas";
import { inventedDocuments } from "./mocks/inventedDocuments";

const kinds = Object.keys(documentAsks) as DocumentKind[];

const propertiesOf = (schema: JsonSchema): Record<string, JsonSchema> =>
  schema.properties as Record<string, JsonSchema>;

const isObject = (value: unknown): value is object => value !== null && typeof value === "object";

// What it is when it is there.
const presentOf = (schema: JsonSchema): JsonSchema =>
  schema.anyOf ? (schema.anyOf[0] as JsonSchema) : schema;

const mayBeNull = ({ anyOf, type }: JsonSchema): boolean => Boolean(anyOf) || Array.isArray(type);

// Every object of a document next to the schema it was asked with.
const compared = (asked: JsonSchema, value: unknown): void => {
  if (Array.isArray(value)) return value.forEach((one) => compared(asked.items as JsonSchema, one));
  if (!isObject(value)) return;
  const schema = presentOf(asked);
  const fields = propertiesOf(schema);
  expect(Object.keys(fields).sort()).toEqual(Object.keys(value).sort());
  expect(schema).toMatchObject({ required: Object.keys(fields), additionalProperties: false });
  for (const [name, one] of Object.entries(value)) compared(fields[name] as JsonSchema, one);
};

// The least it may answer: null wherever it is allowed.
const nothingRead = (schema: JsonSchema): unknown => {
  if (mayBeNull(schema)) return null;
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
  const offered = presentOf(line["paymentMethod"] as JsonSchema).enum as string[];
  expect(offered).toHaveLength(6);
  for (const paymentMethod of offered) {
    const page = { day: null, lines: [{ ...inventedDocuments.notebook.lines[0], paymentMethod }] };
    expect(v.is(documentSchemas.notebook, page)).toBe(true);
  }
});

it("RF-VE-05: amounts are read as they are written in Argentina, the point for thousands", () => {
  const rules = readingRules("2026-12-16");
  for (const said of ["«1.234,50» es 1234.5", "«1.500» es 1500", "«$1500.-» es 1500"])
    expect(rules).toContain(said);
});

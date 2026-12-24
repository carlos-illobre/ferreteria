// RNF-30, ADR-0028 §3: the fields of a Valibot request schema that a client could fill without a bound. A number with
// no upper bound lets 1e999 (Infinity) or 1e300 through and becomes a 500; a text or a list with none can store up
// to the body cap in one row. For the host's test that walks every request schema and expects none.
import type { GenericSchema } from "valibot";

interface Node {
  kind: string;
  type: string;
  pipe?: Node[];
  entries?: Record<string, Node>;
  item?: Node;
  wrapped?: Node;
  key?: Node | string;
  value?: Node;
  options?: Node[];
  requirement?: unknown;
}

// A pipe starts with the schema it refines, which may be piped itself.
const actionsOf = (schema: Node): Node[] =>
  (schema.pipe ?? []).flatMap((step) => (step.kind === "schema" ? actionsOf(step) : [step]));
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
  "strict_object",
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
    // A variant's key is the name of its field, not a schema.
    .filter((child): child is Node => typeof child === "object")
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

// The paths without a bound, under `path` (the schema's name in the host's report); a type the walk does not know
// is reported as «path: type?», so a new kind of field is looked at instead of let through.
export const unboundedFields = (schema: GenericSchema, path: string): string[] =>
  unbounded(schema as unknown as Node, path);

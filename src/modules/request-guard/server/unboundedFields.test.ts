// RNF-30, ADR-0028 §3: the walk that finds texts, numbers and lists a client could send without a bound.
import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { unboundedFields } from "./unboundedFields";

const bounded = v.object({
  name: v.pipe(v.string(), v.trim(), v.maxLength(40)),
  code: v.pipe(v.string(), v.length(4)),
  id: v.pipe(v.string(), v.uuid()),
  day: v.pipe(v.string(), v.isoDate()),
  barcode: v.pipe(v.string(), v.regex(/^\d{8}$/)),
  amount: v.pipe(v.number(), v.minValue(0), v.maxValue(1000)),
  share: v.pipe(v.number(), v.gtValue(0), v.ltValue(1)),
  isPaid: v.boolean(),
  kind: v.picklist(["cash", "card"]),
  version: v.literal(1),
  note: v.nullable(v.optional(v.pipe(v.string(), v.maxLength(200)))),
  extra: v.exactOptional(v.pipe(v.string(), v.maxLength(10))),
  lines: v.pipe(v.array(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(9))), v.maxLength(50)),
  tags: v.pipe(
    v.record(v.pipe(v.string(), v.maxLength(5)), v.boolean()),
    v.check(() => true),
  ),
  paid: v.union([v.literal("no"), v.pipe(v.string(), v.uuid())]),
  method: v.variant("type", [v.object({ type: v.literal("cash") })]),
  trimmed: v.pipe(v.pipe(v.string(), v.maxLength(8)), v.trim()),
});

describe("unboundedFields", () => {
  it("RNF-30: a schema that bounds every field has none", () => {
    expect(unboundedFields(bounded, "sale")).toEqual([]);
  });

  it.each([
    ["a text without a maximum", v.object({ name: v.string() }), ["sale.name"]],
    ["a text without a maximum in a strict object", v.strictObject({ name: v.string() }), ["sale.name"]],
    ["a text whose pattern repeats", v.object({ name: v.pipe(v.string(), v.regex(/^a+$/)) }), ["sale.name"]],
    ["a number without a maximum", v.object({ amount: v.pipe(v.number(), v.minValue(0)) }), ["sale.amount"]],
    ["a number without a minimum", v.object({ amount: v.pipe(v.number(), v.maxValue(9)) }), ["sale.amount"]],
    ["a list without a maximum", v.object({ lines: v.array(v.boolean()) }), ["sale.lines[]"]],
    ["a list of unbounded texts", v.object({ lines: v.array(v.string()) }), ["sale.lines[]", "sale.lines"]],
    ["a type the walk does not know", v.object({ when: v.date() }), ["sale.when: date?"]],
  ])("RNF-30: it finds %s", (_, schema, found) => {
    expect(unboundedFields(schema, "sale")).toEqual(found);
  });
});

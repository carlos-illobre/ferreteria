// ADR-0067 §1, RNF-30: the shape of a whole recipe: its tables, its fields and what it says of the list.
import * as v from "valibot";
import { bounded, maybe, pattern, record, rule, source, text, textTest } from "./recipePieces";
import type { Recipe } from "./recipeTypes";

const price = v.union([
  text,
  v.strictObject({ from: source, per: maybe(source), perPack: maybe(v.boolean()) }),
]);
const percent = v.union([
  text,
  v.strictObject({ from: source, as: maybe(v.picklist(["auto", "percent", "fraction"])) }),
]);
const decimal = v.picklist([",", ".", "auto"]);

const group = v.strictObject({
  when: rule,
  set: record(source),
  clears: maybe(bounded(text, 10)),
  allSides: maybe(v.boolean()),
});

const table = {
  header: v.strictObject({
    titles: bounded(textTest),
    rows: maybe(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(4))),
  }),
  sheets: maybe(v.strictObject({ only: maybe(textTest), except: maybe(textTest) })),
  sideBySide: maybe(v.boolean()),
  optional: maybe(v.boolean()),
  decimal: maybe(decimal),
  ignore: maybe(bounded(rule)),
  stopAt: maybe(rule),
  groups: maybe(bounded(group, 10)),
  groupsAbove: maybe(v.boolean()),
};

const fields = v.strictObject({
  code: source,
  name: source,
  price,
  brand: maybe(source),
  presentation: maybe(source),
  barcodes: maybe(bounded(source, 5)),
  unitsPerPack: maybe(source),
  suggestedPrice: maybe(price),
  vatRate: maybe(percent),
  quantityNote: maybe(source),
  offer: maybe(v.strictObject({ price, until: maybe(source), when: maybe(rule) })),
  unit: maybe(source),
  currency: maybe(v.strictObject({ from: maybe(source), rates: maybe(v.strictObject({ USD: source })) })),
});

const requirable = [
  "brand",
  "presentation",
  "barcodes",
  "unitsPerPack",
  "vatRateE2",
  "quantityNote",
  "unit",
] as const;
const block = v.strictObject({
  ...table,
  fields,
  products: maybe(rule),
  required: maybe(bounded(v.picklist(requirable))),
});
const lookup = v.strictObject({ ...table, key: source, values: record(source) });

const vatRules = v.strictObject({
  rules: bounded(v.strictObject({ pattern, value: v.boolean() })),
  otherwise: maybe(v.nullable(v.boolean())),
});

export const recipeSchema: v.GenericSchema<unknown, Recipe> = v.strictObject({
  version: v.literal(1),
  supplier: text,
  isWithVat: v.nullable(v.union([v.boolean(), vatRules])),
  decimal: maybe(decimal),
  blocks: bounded(block, 20),
  lookups: maybe(record(lookup, 10)),
});

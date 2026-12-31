// RF-VE-16: the measures are strict.
import { expect, it } from "vitest";
import { likenessRules as rules } from "./likenessRules";
import { measureFit } from "./measureFit";
import { readMeasures } from "./readMeasures";

const fit = (written: string, product: string) =>
  measureFit(readMeasures(written).measures, readMeasures(product).measures);

it.each([
  ["8x50", "8 x 50 mm", { factor: 1, isSure: true, hasMore: false }],
  ["8", "8 x 50 mm", { factor: 1, isSure: true, hasMore: true }],
  ["115", "115 x 1 mm", { factor: 1, isSure: true, hasMore: true }],
  ["50 mm n° 8", "8 x 50 mm", { factor: 1, isSure: true, hasMore: false }],
  ["2 cm", "20 mm", { factor: 1, isSure: true, hasMore: false }],
  ["", "8 x 50", { factor: 1, isSure: true, hasMore: true }],
  // The other way round, and twice the same: only one is said twice.
  ["50x8", "8 x 50 mm", { factor: 1, isSure: false, hasMore: false }],
  ["8x8", "8 x 50 x 8", { factor: 1, isSure: true, hasMore: true }],
  ["8x8", "8 x 50", { factor: rules.contradicted, isSure: false, hasMore: true }],
  ["8x55", "8 x 50 mm", { factor: rules.contradicted, isSure: false, hasMore: true }],
  ["10 mm", "10 cm", { factor: rules.contradicted, isSure: false, hasMore: true }],
  ["9x55", "8 x 50", { factor: rules.contradicted ** 2, isSure: false, hasMore: true }],
  // Not said: 100 m of a cable that only says how thick it is.
  ["2,5 mm 100 m", "2,5 mm", { factor: rules.unsaid, isSure: false, hasMore: false }],
  ["20 m", "10 a", { factor: rules.unsaid, isSure: false, hasMore: true }],
])("«%s» in «%s»", (written, product, expected) => {
  expect(fit(written, product)).toEqual(expected);
});

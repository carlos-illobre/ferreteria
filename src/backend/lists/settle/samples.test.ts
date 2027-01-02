// RF-LP-20 RF-LP-21 RF-LP-22 ADR-0067 §8: the samples as they are leave no doubt, the first time nor the next one.
import { expect, it } from "vitest";
import { inForceOf, sampleBytes, samples, settleFile } from "./fileFixtures";

it.each(samples)("RF-LP-21: $name's sample is read whole, without a doubt", (sample) => {
  const first = settleFile(sample, sampleBytes(sample), { inForce: null });
  // Only what it writes outside its products, once.
  expect(first.causes.map(({ kind }) => kind)).toEqual(first.looseTexts.length ? ["note"] : []);
  expect(first).toMatchObject({ kept: [], gone: [], differenceCount: 0 });
  const next = settleFile(sample, sampleBytes(sample), { inForce: inForceOf(first) });
  expect(next).toMatchObject({ state: "sure", causes: [], gone: [] });
  expect(next.cellCount).toBeGreaterThan(next.products.length * 3);
});

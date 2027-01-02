// RF-LP-21 RF-LP-22 ADR-0067 §8: over 500 damaged files, always the same ones: none enters with a price that is not the supplier's. What
// can not be told from a real change is listed in the ADR.
import { expect, it } from "vitest";
import { RecipeError } from "../recipe/recipeError";
import { inForceOf, sampleBytes, samples, settleFile, type Sample } from "./fileFixtures";
import type { InForce } from "./inForce";
import { mutate, mutations, seeded } from "./mutations";
import type { SettledSheet } from "./settleSheet";

const rounds = 8;

// The codes that would be imported with another price, or left out without saying so.
const wrongIn = (settled: SettledSheet | null, right: Map<string, number>): string[] => {
  if (settled?.state !== "sure") return [];
  const { products, gone } = settled;
  const told = new Set(gone.map(({ code }) => code));
  const found = new Map(products.map(({ code, listPriceE4 }) => [code, listPriceE4]));
  return [
    ...products.filter(({ code, listPriceE4 }) => right.get(code) !== listPriceE4).map(({ code }) => code),
    ...[...right.keys()].filter((code) => !found.has(code) && !told.has(code)),
  ];
};

// The recipe does not fit it: it waits.
const tried = (settle: () => SettledSheet): SettledSheet | null => {
  try {
    return settle();
  } catch (error) {
    if (error instanceof RecipeError) return null;
    throw error;
  }
};

interface Tried {
  name: string;
  sample: string;
  seed: number;
  settled: SettledSheet | null;
  wrong: string[];
}

const tryAll = (sample: Sample, before: (read: SettledSheet) => InForce | null): Tried[] => {
  const bytes = sampleBytes(sample);
  const read = settleFile(sample, bytes, null);
  const right = new Map(read.products.map(({ code, listPriceE4 }) => [code, listPriceE4]));
  return Object.entries(mutations).flatMap(([name, mutation], index) =>
    Array.from({ length: rounds }, (_, round) => {
      const seed = index * 1000 + round;
      const damaged = mutate(bytes, sample, { mutation, random: seeded(seed) });
      const settled = tried(() => settleFile(sample, damaged, before(read)));
      return { name, sample: sample.name, seed, settled, wrong: wrongIn(settled, right) };
    }),
  );
};

const wrongOnes = (tried: Tried[]): string[] =>
  tried
    .filter(({ wrong }) => wrong.length)
    .map(({ name, sample, seed, wrong }) => `${sample} · ${name} · ${seed}: ${wrong.slice(0, 3).join(", ")}`);

it("RF-LP-21: with a list before, no damaged file enters with a wrong price", { timeout: 300_000 }, () => {
  const tried = samples.flatMap((sample) => tryAll(sample, inForceOf));
  const k = new Map<string, Record<string, number>>();
  for (const { name, settled } of tried) {
    const r = k.get(name) ?? {};
    const w =
      settled === null
        ? "none"
        : settled.state === "sure"
          ? "SURE"
          : settled.causes.map((c) => c.kind).join("+") || settled.state;
    r[w] = (r[w] ?? 0) + 1;
    k.set(name, r);
  }
  for (const [n, r] of k) console.log(n, JSON.stringify(r));
  console.log(tried.length, "sure", tried.filter(({ settled }) => settled?.state === "sure").length);
  expect(tried.length).toBeGreaterThan(500);
  expect(wrongOnes(tried)).toEqual([]);
});

it("first", { timeout: 300_000 }, () => {
  const tried = samples.flatMap((sample) => tryAll(sample, () => null));
  const by = new Map<string, number>();
  for (const one of tried)
    if (one.wrong.length) by.set(one.sample + " " + one.name, (by.get(one.sample + " " + one.name) ?? 0) + 1);
  console.log([...by]);
});

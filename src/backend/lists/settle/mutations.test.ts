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
  const other = settled.products.filter(({ code, listPriceE4 }) => right.get(code) !== listPriceE4);
  const told = new Set([...settled.products, ...settled.gone].map(({ code }) => code));
  return [...other.map(({ code }) => code), ...[...right.keys()].filter((code) => !told.has(code))];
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
  expect(tried.length).toBeGreaterThan(500);
  expect(wrongOnes(tried)).toEqual([]);
  // Only what changes no price is imported without asking: a code kept as a number shows the same.
  const imported = tried.filter(({ settled }) => settled?.state === "sure").map(({ name }) => name);
  expect([...new Set(imported)]).toEqual(["a code kept as a number"]);
});

// ADR-0067 §5: with no list before nor questions, as the old readers would import it: what only the questions of a new format cover.
it(
  "RF-LP-21: the first list of a supplier needs its questions: the rest does not see these",
  { timeout: 300_000 },
  () => {
    const tried = samples.flatMap((sample) => tryAll(sample, () => null));
    const wrong = new Set(tried.filter((one) => one.wrong.length).map(({ name }) => name));
    expect([...wrong].sort()).toEqual([
      "a group of rows missing",
      "a stretch of prices multiplied",
      "a stretch of prices some rows away",
      "every price with VAT in it",
      "two columns changed places under their titles",
    ]);
  },
);

// RF-LP-21 RF-LP-22 ADR-0067 §8: over 2,000 damaged files, always the same ones, with a list before, without one and through the old readers: none
// goes in without asking, but the ones the ADR lists.
import { expect, it } from "vitest";
import * as xlsx from "xlsx";
import { sheetJob } from "../apart/sheetJob";
import { RecipeError } from "../recipe/recipeError";
import { inForceOf, readBoth, sampleBytes, samples, settleFile, type Sample } from "./fileFixtures";
import type { Cause } from "./causeTypes";
import type { InForce } from "./inForce";
import { mutate, mutations, seeded } from "./mutations";
import { offerMutations } from "./reviewMutations";
import type { SettledSheet } from "./settleSheet";

const rounds = 8;
const always = new Set<string>(["newPrice", "newPack", "newVat"]);

// What is asked of it besides what a first list always asks; null: it is not even read.
type Doubts = string[] | null;

interface Damaged {
  name: string;
  sample: Sample;
  bytes: Uint8Array;
  before: InForce;
}

// Of the texts outside the products, only the ones the sample does not have.
const isAsked =
  (known: Set<string>) =>
  ({ kind, titles }: Cause): boolean =>
    kind === "note" ? titles.some((text) => !known.has(text)) : !always.has(kind);

const byRecipe = ({ sample, bytes, before }: Damaged, isFirst = false): Doubts => {
  try {
    const settled = settleFile(sample, bytes, { inForce: isFirst ? null : before, isNewFormat: isFirst });
    return settled.causes.filter(isAsked(new Set(before.looseTexts))).map(({ kind }) => kind);
  } catch (error) {
    if (error instanceof RecipeError) return null;
    throw error;
  }
};

const byOldReader = ({ name, file }: Sample, bytes: Uint8Array, before: InForce): Doubts => {
  const answer = sheetJob({
    ...{ ...readBoth(bytes), fileName: file, recipes: [], inForce: { [name]: before }, rulings: [] },
    ...{ isByReader: true, isDraft: false },
  });
  return answer.kind === "read" ? answer.sheet.causeKinds : null;
};

const offersOf = (sample: Sample, bytes: Uint8Array): [string, Uint8Array][] =>
  sample.name === "IXNOVA"
    ? Object.entries(offerMutations).flatMap(([name, change]) =>
        [8, 9, 10, 11].map((row): [string, Uint8Array] => {
          const book = xlsx.read(bytes, { cellNF: true, cellStyles: true });
          change(book.Sheets["Ofertas vigentes"] as xlsx.WorkSheet, row);
          return [name, xlsx.write(book, { type: "buffer", bookType: "xlsx" }) as Uint8Array];
        }),
      )
    : [];

const damagedOf = (sample: Sample): Damaged[] => {
  const bytes = sampleBytes(sample);
  const read: SettledSheet = settleFile(sample, bytes, { inForce: null });
  const before = inForceOf(read);
  const inRows = Object.entries(mutations).flatMap(([name, mutation], index) =>
    Array.from({ length: rounds }, (_, round): [string, Uint8Array] => [
      name,
      mutate(bytes, sample, { mutation, random: seeded(index * 1000 + round) }),
    ]),
  );
  return [...inRows, ...offersOf(sample, bytes)].map(([name, file]) => ({
    name,
    sample,
    bytes: file,
    before,
  }));
};

const all = samples.flatMap(damagedOf);
// The kinds that raise no doubt, at least once.
const silent = (doubtsOf: (damaged: Damaged) => Doubts): string[] =>
  [...new Set(all.filter((one) => doubtsOf(one)?.length === 0).map(({ name }) => name))].sort();

// It shows the same, and is the same product.
const harmless = "a code kept as a number";

it("RF-LP-21: with a list before, no damaged file goes in without asking", { timeout: 300_000 }, () => {
  expect(all.length).toBeGreaterThan(750);
  expect(silent((damaged) => byRecipe(damaged))).toEqual([harmless]);
});

it("RF-LP-21: through the old reader, neither", { timeout: 300_000 }, () => {
  const found = silent(({ sample, bytes, before }) => byOldReader(sample, bytes, before));
  // The price it loads is right: the cell beside it says the same one.
  expect(found).toEqual([harmless, "a price a format shows as another"]);
});

it("RF-LP-21: without a list before, what nothing in the file gives away", { timeout: 300_000 }, () => {
  expect(silent((damaged) => byRecipe(damaged, true))).toEqual([
    harmless,
    "a code written in another way",
    "a group of rows missing",
    "a product without its name",
    "a stretch of prices multiplied",
    "a stretch of prices some rows away",
    "another pack",
    "every price with VAT in it",
    "the names of a stretch one row away",
    "two codes exchanged",
    "two columns changed places under their titles",
  ]);
});

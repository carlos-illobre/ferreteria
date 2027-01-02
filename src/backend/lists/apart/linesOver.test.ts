// RF-LP-21 ADR-0067 §6: an old reader as the second reading of a sheet with more lines over its titles than it knows.
import { expect, it } from "vitest";
import * as xlsx from "xlsx";
import { inForceOfProducts } from "../settle/askingFixtures";
import { readBoth, sampleBytes, samples, type Sample } from "../settle/fileFixtures";
import type { ReadSheet, SheetJobInput } from "./jobTypes";
import { sheetJob } from "./sheetJob";

const [erpa, , threeGe] = samples as [Sample, Sample, Sample];
const base = { inForce: {}, rulings: [], recipes: [], isByReader: false, isDraft: false, other: null };

const changed = (sample: Sample, change: (sheet: xlsx.WorkSheet) => void): Uint8Array => {
  const book = xlsx.read(sampleBytes(sample), { cellNF: true, cellStyles: true });
  change(book.Sheets[sample.tab] as xlsx.WorkSheet);
  return xlsx.write(book, { type: "buffer", bookType: "xlsx" }) as Uint8Array;
};
const read = (sample: Sample, bytes: Uint8Array, more: Partial<SheetJobInput>): ReadSheet => {
  const answer = sheetJob({ ...base, ...readBoth(bytes), fileName: sample.file, ...more });
  return (answer as Extract<typeof answer, { kind: "read" }>).sheet;
};

it("RF-LP-21: a line more over the titles does not stop a list its recipe reads: the second reading finds them too", () => {
  for (const sample of [erpa, threeGe]) {
    const bytes = changed(sample, (sheet) => {
      const rows = xlsx.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: null });
      for (const key of Object.keys(sheet)) if (!key.startsWith("!")) Reflect.deleteProperty(sheet, key);
      xlsx.utils.sheet_add_aoa(sheet, [["Lista vigente"], ...rows]);
    });
    const formatId = sample.name === "ERPA" ? "erpa" : "3ge";
    const { recipe, rulings } = sample;
    const recipes = [{ id: "r", formatId, recipe, second: null, rulings }];
    const own = read(sample, sampleBytes(sample), { recipes });
    const inForce = { [sample.name]: inForceOfProducts(own.products) };
    expect(read(sample, bytes, { recipes, inForce })).toMatchObject({ state: "sure", secondBy: "reader" });
  }
});

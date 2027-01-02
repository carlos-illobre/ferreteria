// RF-LP-21 ADR-0067 §6: an old reader as the second reading, and as the only one when a person chose it: it says no place, so each product is looked for
// in the sheet, and the ones that are not there, or are hidden, are asked about.
import { afterEach, describe, expect, it, vi } from "vitest";
import * as xlsx from "xlsx";
import { parsers } from "../parsers";
import { inForceOfProducts, questionOf, rulingFor } from "../settle/askingFixtures";
import type { Product, Ruling } from "../settle/causeTypes";
import { readBoth, sampleBytes, samples, type Sample } from "../settle/fileFixtures";
import type { ReadSheet, SheetJobInput } from "./jobTypes";
import { sheetJob } from "./sheetJob";

afterEach(() => void vi.restoreAllMocks());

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
const withReader = (products: Product[] = [], rulings: Ruling[] = []): Partial<SheetJobInput> => ({
  recipes: [{ id: "r", formatId: "erpa", recipe: erpa.recipe, second: null, rulings: erpa.rulings }],
  ...{ inForce: { ERPA: inForceOfProducts(products) }, rulings },
});
// The old reader says something else of the first product.
const saying = (change: (product: Product) => Partial<Product>): void => {
  const reader = parsers.find(({ id }) => id === "erpa") as (typeof parsers)[number];
  const real = reader.parse;
  vi.spyOn(reader, "parse").mockImplementation((...given) => {
    const list = real(...given);
    const [first, ...rest] = list.products as [Product, ...Product[]];
    return { ...list, products: [{ ...first, ...change(first) }, ...rest] };
  });
};

describe("the old reader as the second reading (ADR-0067 §6)", () => {
  const { products } = read(erpa, sampleBytes(erpa), withReader());
  const answerWith = (said: string): ReadSheet => {
    const asked = read(erpa, sampleBytes(erpa), withReader(products));
    return read(erpa, sampleBytes(erpa), withReader(products, [rulingFor(asked, said)]));
  };

  it("RF-LP-21: the same, it is sure", () => {
    expect(read(erpa, sampleBytes(erpa), withReader(products))).toMatchObject({
      state: "sure",
      secondBy: "reader",
    });
  });

  it.each([
    ["brand", "Otra marca"],
    ["presentation", "Otra medida"],
    ["name", "Otro nombre"],
    ["barcodes", ["7790000000001"]],
    ["supplierPriceE4", 77_0000],
    ["quantityNote", "Otra nota"],
  ] as [keyof Product, never][])("RF-LP-21: another %s waits, and may be the right one", (field, value) => {
    saying(() => ({ [field]: value }));
    const text = field === "supplierPriceE4" ? "$ 77,00" : String(value);
    expect(answerWith(text).products[0]?.[field]).toEqual(value);
  });

  it("RF-LP-22: an offer it can not say the cell of is not taken: the product stays as it was", () => {
    saying(() => ({ offerPriceE4: 10_000, offerUntilDay: null }));
    expect(answerWith("$ 1,00, sin fecha").kept).toEqual([products[0]?.code]);
  });

  it("RF-LP-21: of a product it does not find in the sheet, the price it says is asked about", () => {
    saying(() => ({ code: "NO-ESTA" }));
    const asked = read(erpa, sampleBytes(erpa), withReader(products));
    expect(asked.causeKinds).toEqual(["difference", "difference"]);
  });
});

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

describe("«Importar con el lector de antes» (RF-LP-02)", () => {
  const before = inForceOfProducts(read(threeGe, sampleBytes(threeGe), { isByReader: true }).products);
  const byReader = { isByReader: true, inForce: { "3GE": before } };

  it("RF-LP-21: what the supplier hid is asked about, without a row to show", () => {
    const hidden = changed(threeGe, (sheet) => void (sheet["!rows"] = [{}, {}, { hidden: true }]));
    const sheet = read(threeGe, hidden, byReader);
    expect(sheet.causeKinds).toEqual(["unseen"]);
    expect(questionOf(sheet)).toMatchObject({ options: [], piece: null, canPoint: false });
    expect(JSON.stringify(questionOf(sheet).product)).not.toContain("fila");
    const left = read(threeGe, hidden, { ...byReader, rulings: [rulingFor(sheet, "leave")] });
    expect(left).toMatchObject({ state: "sure", kept: [expect.any(String)] });
  });

  it("RF-LP-21: with the whole column of prices hidden, all of them", () => {
    const hidden = changed(threeGe, (sheet) => void (sheet["!cols"] = [{}, {}, { hidden: true }]));
    const sheet = read(threeGe, hidden, { isByReader: true });
    expect(sheet.causeKinds).toContain("unseen");
    expect(sheet.state).toBe("asks");
  });

  it("RF-LP-20: a price far from the one it had, though the reader says no title", () => {
    const [first] = before.products;
    const other = {
      ...before,
      products: before.products.map((one) => (one === first ? { ...one, priceE4: one.priceE4 * 9 } : one)),
    };
    expect(
      read(threeGe, sampleBytes(threeGe), { isByReader: true, inForce: { "3GE": other } }).causeKinds,
    ).toEqual(["jump"]);
  });

  const both =
    (one: (sheet: xlsx.WorkSheet) => void, other: typeof one) =>
    (sheet: xlsx.WorkSheet): void => {
      one(sheet);
      other(sheet);
    };
  const row = (at: number, cells: (string | number | null)[]) => (sheet: xlsx.WorkSheet) =>
    void xlsx.utils.sheet_add_aoa(sheet, [cells], { origin: { r: at, c: 0 } });
  it.each([
    ["a row it did not read", row(57, ["X1", "Nuevo", "consultar", 1, 1]), "rows"],
    [
      "a title nobody knew, with data",
      both(
        row(0, [null, null, null, null, null, null, "Contado"]),
        row(2, [null, null, null, null, null, null, 99.5]),
      ),
      "columns",
    ],
    ["another header", row(57, ["Código", "Descripción", "Precio Bulto"]), "titles"],
    ["a row with its cells out of place", row(2, [null, "CFCINTSA0101", "Cinta", 5, 6]), "rows"],
  ] as [string, (sheet: xlsx.WorkSheet) => void, string][])(
    "RF-LP-21: %s is asked about, as of a recipe",
    (_, change, kind) => {
      expect(read(threeGe, changed(threeGe, change), byReader).causeKinds).toContain(kind);
    },
  );

  it("RF-LP-21: a hidden new product left out is told, though nobody knows its row", () => {
    const [first, ...others] = before.products;
    const without = { isByReader: true, inForce: { "3GE": { ...before, products: others } } };
    const hidden = changed(threeGe, (sheet) => void (sheet["!rows"] = [{}, {}, { hidden: true }]));
    const ruling = rulingFor(read(threeGe, hidden, without), "leave");
    const left = read(threeGe, hidden, { ...without, rulings: [ruling] });
    expect(first).toBeDefined();
    expect(left.unread).toEqual([
      { ...{ sheet: "Lista", row: 0 }, reason: expect.stringContaining("quedó afuera") },
    ]);
  });

  it("RF-LP-21: the sheet as it came asks nothing", () => {
    expect(read(threeGe, sampleBytes(threeGe), byReader).state).toBe("sure");
  });
});

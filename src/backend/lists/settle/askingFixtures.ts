// Tests only: a small sheet through everything the process apart does with it, in this same process, and a person who answers each question
// by one of its texts (RF-LP-21).
import * as xlsx from "xlsx";
import { recipeWith } from "../recipe/recipeFixtures";
import type { Recipe, RecipeFields } from "../recipe/recipeTypes";
import { sheetJob } from "../apart/sheetJob";
import type { JobRecipe, ReadSheet, SheetJobInput } from "../apart/jobTypes";
import type { Choice, Product, Ruling } from "./causeTypes";
import { readBoth } from "./fileFixtures";
import type { InForce } from "./inForce";

export type Cells = (string | number | null)[][];
export type Change = (sheet: xlsx.WorkSheet) => void;

export const workbook = (sheets: Record<string, Cells>, change: Change = () => undefined): Uint8Array => {
  const book = xlsx.utils.book_new();
  for (const [name, rows] of Object.entries(sheets)) {
    const sheet = xlsx.utils.aoa_to_sheet(rows);
    change(sheet);
    xlsx.utils.book_append_sheet(book, sheet, name);
  }
  return xlsx.write(book, { type: "buffer", bookType: "xlsx" }) as Uint8Array;
};

export interface Asking {
  fields?: Partial<RecipeFields>;
  // Of the second recipe, when it reads something else.
  second?: Partial<RecipeFields>;
  recipe?: Partial<Recipe>;
  inForce?: InForce;
  // Its first list: what decides the money is asked.
  isNew?: boolean;
  change?: Change;
  more?: Partial<SheetJobInput>;
}

const recipeOf = ({ fields = {}, second = fields, recipe = {} }: Asking): JobRecipe => ({
  ...{ id: "r", formatId: "ejemplo", rulings: [] },
  recipe: recipeWith({ fields }, { isWithVat: false, ...recipe }),
  second: recipeWith({ fields: second }, { isWithVat: false, ...recipe }),
});

// The same list, as if it were in force.
export const inForceOfProducts = (products: Product[], more: Partial<InForce> = {}): InForce => ({
  ...{ day: null, importedAt: "2026-12-01T12:00:00.000Z", isWithVat: false, fileHash: null },
  symbolicE4: 10_000,
  products: products.map(({ code, name, brand, sheet, place, ...rest }) => ({
    ...{ code, name, brand, sheet, row: place?.row ?? null, priceE4: rest.listPriceE4 },
    ...{ suggestedE4: rest.supplierPriceE4, vatRateE2: rest.vatRateE2 },
  })),
  ...more,
});

export const readAsking = (
  sheets: Cells | Record<string, Cells>,
  asking: Asking = {},
  rulings: Ruling[] = [],
): ReadSheet => {
  const { inForce, isNew = false, change, more } = asking;
  const bytes = workbook(Array.isArray(sheets) ? { Lista: sheets } : sheets, change);
  const same = inForce ?? inForceOfProducts([]);
  const answer = sheetJob({
    ...{ ...readBoth(bytes), fileName: "ejemplo.xlsx", recipes: [recipeOf(asking)], rulings },
    ...{ inForce: isNew ? {} : { Ejemplo: same }, isByReader: false, isDraft: false, ...more },
  });
  if (answer.kind !== "read") throw new Error(`It was ${JSON.stringify(answer)}.`);
  return answer.sheet;
};

const textsOf = ({ text, note }: { text: string; note: string | null }): string => `${text} ${note ?? ""}`;

// What a person says of the question there is now; «leave» and «redo» are «Ninguno de estos».
export const rulingFor = ({ asked }: ReadSheet, said: string): Ruling => {
  const [variant] = asked?.variants ?? [];
  if (!asked || !variant) throw new Error("It asks nothing.");
  const option = variant.question.options.find((one) => textsOf(one).includes(said));
  const choice: Choice | undefined =
    said === "leave" || said === "redo" ? { kind: said } : variant.choices[option?.id ?? ""];
  if (!choice) throw new Error(`«${said}» is none of ${variant.question.options.map(textsOf).join(" | ")}.`);
  const { key, kind, rowKeys, titles } = asked;
  return {
    ...{ key, kind, rowKeys, titles, choice, asked: variant.question.ask, answered: said },
    ...{ userId: null, at: "2026-12-16T15:00:00.000Z", place: variant.place },
  };
};

export interface Talk {
  sheet: ReadSheet;
  // What was asked, in order.
  asks: string[];
  rulings: Ruling[];
}

// Answers one question after the other, as the path does.
export const talk = (sheets: Cells | Record<string, Cells>, asking: Asking, answers: string[]): Talk => {
  const rulings: Ruling[] = [];
  const asks: string[] = [];
  let sheet = readAsking(sheets, asking);
  for (const said of answers) {
    asks.push(sheet.asked?.variants[0]?.question.ask ?? "");
    rulings.push(rulingFor(sheet, said));
    sheet = readAsking(sheets, asking, rulings);
  }
  return { sheet, asks, rulings };
};

export const pricesOf = ({ products }: ReadSheet): Record<string, number> =>
  Object.fromEntries(products.map(({ code, listPriceE4 }) => [code, listPriceE4 / 10_000]));

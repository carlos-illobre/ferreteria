// Tests only: a small sheet through everything the process apart does with it, in this same process, and a person who answers each question
// by one of its texts (RF-LP-21).
import { expect } from "vitest";
import * as xlsx from "xlsx";
import type { AskedCause, AskedVariant } from "../question/askedCause";
import { recipeWith } from "../recipe/recipeFixtures";
import type { Recipe, RecipeFields } from "../recipe/recipeTypes";
import { sheetJob } from "../apart/sheetJob";
import type { JobRecipe, ReadSheet, SheetJobInput } from "../apart/jobTypes";
import type { SheetPiece, SheetQuestion } from "@shared/lists/sheetPathTypes";
import type { ProductPlace } from "../parsedList";
import type { Choice, Product, Ruling } from "./causeTypes";
import { seenOf } from "../checkSaved";
import { rebuild } from "../seen/rebuild";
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
  ...{ importId: "i", uploadedAt: "2026-12-01T12:00:00.000Z" },
  ...{ day: null, importedAt: "2026-12-01T12:00:00.000Z", isWithVat: false, fileHash: null },
  ...{ symbolicE4: 10_000, looseTexts: null },
  products: products.map(({ code, name, brand, sheet, place, ...rest }) => ({
    ...{ code, name, brand, sheet, row: (place as ProductPlace).row, priceE4: rest.listPriceE4 },
    ...{ suggestedE4: rest.supplierPriceE4, vatRateE2: rest.vatRateE2 },
    ...{ barcodes: rest.barcodes, offerE4: rest.offerPriceE4, unitsPerPack: rest.unitsPerPack },
  })),
  ...more,
});

const inputOf = (asking: Asking): SheetJobInput => {
  const { inForce = inForceOfProducts([]), isNew, more } = asking;
  return {
    ...{ fileName: "ejemplo.xlsx", recipes: [recipeOf(asking)], rulings: [] },
    ...{
      inForce: isNew ? {} : { Ejemplo: inForce },
      isByReader: false,
      isDraft: false,
      other: null,
      ...more,
    },
  };
};

export const readAsking = (
  sheets: Cells | Record<string, Cells>,
  asking: Asking = {},
  rulings: Ruling[] = [],
): ReadSheet => {
  const bytes = workbook(Array.isArray(sheets) ? { Lista: sheets } : sheets, asking.change);
  const answer = sheetJob({ ...readBoth(bytes), ...inputOf(asking), rulings });
  const { sheet } = answer as Extract<typeof answer, { kind: "read" }>;
  // What would be saved is what its cells say (checkSaved).
  if (sheet.state === "sure") expect(rebuild(seenOf(sheet.shown), sheet.products).mismatches).toEqual([]);
  return sheet;
};

const textsOf = ({ text, note }: { text: string; note: string | null }): string => `${text} ${note}`;

// «cell Contado»: the cell of that column, pointed at in the sheet.
const pointed = ({ question: { piece } }: AskedVariant, title: string): Choice => {
  const place = (piece as SheetPiece).columns.findIndex((column) => column.title === title);
  expect((piece as SheetPiece).pointable).toContain(place);
  return { kind: "cell", title, column: place };
};

const choiceOf = (variant: AskedVariant, said: string): Choice => {
  if (said === "leave") return { kind: "leave" };
  if (said.startsWith("cell ")) return pointed(variant, said.slice(5));
  const texts = variant.question.options.map((one) => `${one.id}|${textsOf(one)}`);
  const id = texts.find((text) => text.includes(said))?.split("|")[0];
  expect([texts, id !== undefined]).toEqual([texts, true]);
  return variant.choices[String(id)] as Choice;
};

// What a person says of the question there is now; «leave» is «Ninguno de estos».
export const rulingFor = ({ asked }: ReadSheet, said: string): Ruling => {
  const { key, kind, rowKeys, titles, variants } = asked as AskedCause;
  const [variant] = variants as [AskedVariant];
  const choice = choiceOf(variant, said);
  return {
    ...{ key, kind, rowKeys, titles, choice, asked: variant.question.ask, answered: said },
    ...{ userId: null, at: "2026-12-16T15:00:00.000Z", place: variant.place },
  };
};

export const questionOf = ({ asked }: ReadSheet): SheetQuestion =>
  ((asked as AskedCause).variants as [AskedVariant])[0].question;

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
    rulings.push(rulingFor(sheet, said));
    asks.push(String(rulings.at(-1)?.asked));
    sheet = readAsking(sheets, asking, rulings);
  }
  return { sheet, asks, rulings };
};

export const pricesOf = ({ products }: ReadSheet): Record<string, number> =>
  Object.fromEntries(products.map(({ code, listPriceE4 }) => [code, listPriceE4 / 10_000]));

export const head = ["Código", "Detalle", "Precio"];
// Prices far from each other, as a real list's.
export const listOf = (
  count: number,
  change: (price: number, at: number) => number = (price) => price,
): Cells => [
  head,
  ...Array.from({ length: count }, (_, at) => [
    `A${at}`,
    `Artículo ${at}`,
    change(100 + ((at * 37) % 90) * 3, at),
  ]),
];

// CU-05 RF-LP-03 RF-LP-11 RF-LP-13 ADR-0025: the 3GE list: sheet «Lista», header in row 1, a group row with only
// the brand before its products, empty rows between groups; no VAT, no barcodes, no date but in the file name.
import type { ParsedList } from "../parsedList";
import type { SheetBook } from "@backend/app/readBook";
import type { ParserContract } from "../parserContract";
import { toE4 } from "@shared/units/toE4";
import { cellText } from "./cellText";

type Row = SheetBook[number]["rows"][number];
type Product = ParsedList["products"][number];

const sheetName = "Lista";
const header = ["Código", "Descripción", "Precio Unitario", "Bulto", "Precio Bulto"];
// 3GE's catch-all group is not a brand.
const noBrand = "Varios";
const packPrice = new Intl.NumberFormat("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const isEmpty = (row: Row): boolean => row.every((cell) => cell === null);
const isGroup = (row: Row): boolean =>
  typeof row[0] === "string" && row.slice(1).every((cell) => cell === null);
const isProduct = (row: Row): boolean =>
  typeof row[0] === "string" && typeof row[1] === "string" && typeof row[2] === "number";

// The bulk price is a quantity discount in its own column: written as a note, as RF-LP-13 shows them.
const quantityNote = (row: Row): string | null =>
  typeof row[4] === "number" && row[4] < Number(row[2])
    ? `x ${String(row[3])} un. $ ${packPrice.format(row[4])} c/u`
    : null;

const product = (row: Row, brand: string | null): Product => ({
  code: String(row[0]).trim(),
  name: cellText(row[1]),
  brand,
  presentation: null,
  barcodes: [],
  unitsPerPack: typeof row[3] === "number" ? row[3] : null,
  listPriceE4: toE4(Number(row[2])),
  supplierPriceE4: null,
  // The list says no rate: hardware is at the general rate.
  vatRateE2: 2100,
  quantityNote: quantityNote(row),
  offerPriceE4: null,
  offerUntilDay: null,
  unit: null,
  sheet: sheetName,
});

const groupBrand = (row: Row): string | null => (row[0] === noBrand ? null : String(row[0]).trim());

const rowsOf = (book: SheetBook): Row[] => book.find(({ name }) => name === sheetName)?.rows ?? [];

const recognize = (book: SheetBook): boolean => {
  const [first = []] = rowsOf(book);
  return header.every((title, column) => first[column] === title);
};

const parse = (book: SheetBook): ParsedList => {
  const list: ParsedList = { supplier: "3GE", isWithVat: null, products: [], unreadRows: 0 };
  let brand: string | null = null;
  for (const row of rowsOf(book).slice(1)) {
    if (isProduct(row)) list.products.push(product(row, brand));
    else if (isGroup(row)) brand = groupBrand(row);
    else if (!isEmpty(row)) list.unreadRows += 1;
  }
  return list;
};

export const parser3ge: ParserContract = { id: "3ge", codeTitle: "Código", recognize, parse };

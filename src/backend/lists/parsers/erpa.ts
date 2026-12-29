// CU-05 RF-LP-03 RF-LP-11 RF-LP-13 ADR-0025 §1: parser of ERPA's list (SUPRABOND, BULIT…): one sheet whose
// first row holds ERPA's column names, one product per row, padded texts, a suggested price and an EAN.
import type { ParsedList } from "../parsedList";
import type { SheetBook } from "@backend/app/readBook";
import type { ParserContract } from "../parserContract";
import { toE4 } from "@shared/units/toE4";
import { cellText } from "./cellText";

type Cell = string | number | null;
type Product = ParsedList["products"][number];

const columns = [
  "ListaPrecio_Id",
  "DescripcionLista",
  "Producto_id",
  "Marca_Id",
  "CantidadCaja",
  "Envase",
  "Presentacion",
  "DescripcionGrupo",
  "Descripcion",
  "ListaPrecio",
  "PrecioSugerido",
  "PRECIO_SUGERIDO_ONLINE",
  "CodigoBarra",
] as const;
type Column = (typeof columns)[number];

// The list does not say the VAT (README of the samples): the user answers with or without (RF-LP-06) and the
// rate is the general one.
const generalVatRateE2 = 2100;

const orNull = (text: string): string | null => (text === "" ? null : text);

const headerOf = (rows: Cell[][]): string[] => (rows[0] ?? []).map(cellText);
const isErpaSheet = (sheet: SheetBook[number]): boolean => {
  const header = headerOf(sheet.rows);
  return columns.every((column) => header.includes(column));
};

// «12», «24 blisters», «10 tiras x 5 unidades» (50 units: the list prices each one); empty: not said.
const unitsPerPack = (text: string): number | null => {
  const numbers = (text.match(/^(\d+)\D*?(?:x\s*(\d+))?\D*$/i) ?? []).slice(1, 3).filter(Boolean);
  return numbers.length === 0 ? null : numbers.reduce((total, n) => total * Number(n), 1);
};

type Get = (column: Column) => Cell;

// One row of the sample has no description: its group («Sierras») names it.
const nameOf = (get: Get): string => cellText(get("Descripcion")) || cellText(get("DescripcionGrupo"));

const details = (get: Get): Omit<Product, "code" | "name" | "listPriceE4" | "sheet"> => {
  const suggested = get("PrecioSugerido");
  const barcode = cellText(get("CodigoBarra"));
  const presentation = [cellText(get("Presentacion")), cellText(get("Envase"))].filter(Boolean).join(", ");
  return {
    brand: orNull(cellText(get("Marca_Id"))),
    presentation: orNull(presentation),
    barcodes: barcode === "" ? [] : [barcode],
    unitsPerPack: unitsPerPack(cellText(get("CantidadCaja"))),
    supplierPriceE4: typeof suggested === "number" ? toE4(suggested) : null,
    vatRateE2: generalVatRateE2,
    quantityNote: null,
    offerPriceE4: null,
    offerUntilDay: null,
    unit: null,
  };
};

const readProduct = (get: Get, sheet: string): Product | null => {
  const code = cellText(get("Producto_id"));
  const name = nameOf(get);
  const price = get("ListaPrecio");
  if (code === "" || name === "" || typeof price !== "number") return null;
  return { code, name, listPriceE4: toE4(price), ...details(get), sheet };
};

// Each non-empty row of an ERPA sheet: its product, or null when it cannot be read.
const readSheet = (sheet: SheetBook[number]): (Product | null)[] => {
  const header = headerOf(sheet.rows);
  return sheet.rows
    .slice(1)
    .filter((row) => row.some((cell) => cellText(cell) !== ""))
    .map((row) => readProduct((column) => row[header.indexOf(column)] ?? null, sheet.name));
};

const parse = (book: SheetBook): ParsedList => {
  const read = book.filter(isErpaSheet).flatMap(readSheet);
  const products = read.filter((product): product is Product => product !== null);
  return { supplier: "ERPA", isWithVat: null, products, unreadRows: read.length - products.length };
};

export const erpa: ParserContract = {
  id: "erpa",
  codeTitle: "Producto_id",
  recognize: (book) => book.some(isErpaSheet),
  parse,
};

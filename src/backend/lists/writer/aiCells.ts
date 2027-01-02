// RNF-22 ADR-0067 §9: the cells of a supplier's sheet as the AI gets them: with their products and prices, and nobody's contact. A phone or a CUIT
// may be kept as a number, and a person may be named over the table, under it or in a column of its own.
import type { SheetCell } from "@backend/app/readBook";
import type { SampleInventor } from "@backend/app/sampleInventor";
import { sampleText } from "@backend/app/sampleText";
import { dataText, shapeOf, withoutNames, type ColumnUse } from "./aiColumns";
import { cellText } from "../cellText";
import { isFilled } from "../recipe/cleanCell";
import { foldCell } from "../recipe/foldText";
import { isAmount } from "../recipe/looksPriced";

type Row = SheetCell[];

// Of ten million on, a whole number is more likely a phone, a DNI or a CUIT than a price; the AI only needs how long it is.
const leastContact = 10_000_000;
const mostDigits = 8;
const isLongNumber = (cell: SheetCell): boolean =>
  typeof cell === "number" && Number.isInteger(cell) && Math.abs(cell) >= leastContact;

const cuit = /^(?:2[0347]|3[034])[-\s.]?\d{8}[-\s.]?\d$/;
const isCuit = (cell: SheetCell): boolean => isFilled(cell) && cuit.test(cellText(cell));

const amountsIn = (row: Row): number =>
  row.filter((cell) => isAmount(cell) && !isCuit(cell) && !isLongNumber(cell)).length;

// Something with a name or a code in letters, and what may be its price.
export const isProductRow = (row: Row): boolean =>
  amountsIn(row) > 0 && row.some((cell) => /\p{L}/u.test(cellText(cell)) && !isAmount(cell));

const isContactRow = (row: Row): boolean => {
  const isNamed = row.some((cell) => typeof cell === "string" && sampleText.isContact(cell));
  return amountsIn(row) < 2 && (isNamed || row.some(isCuit));
};

// Over or under the products, only what a note of a list says stays.
export type RowPlace = "product" | "loose";

const cleanText = (text: string, place: RowPlace, inventor: SampleInventor): string => {
  if (isAmount(text) && text.replace(/\D/g, "").length < mostDigits) return text;
  if (place === "product") return sampleText.kept(text, inventor);
  return sampleText.isListNote(text)
    ? withoutNames(sampleText.kept(text, inventor), [])
    : sampleText.invented(text, "note", inventor);
};

const asUsed: Record<ColumnUse, (text: string) => string> = {
  names: (text) => text,
  data: dataText,
  unused: shapeOf,
};

const cleanNumber = (cell: SheetCell, inventor: SampleInventor): SheetCell =>
  isLongNumber(cell) ? Number(inventor.digits(String(cell))) : cell;

export const cleanRow = (
  row: Row,
  { place, uses }: { place: RowPlace; uses: ColumnUse[] },
  inventor: SampleInventor,
): Row => {
  const isContact = isContactRow(row);
  return row.map((cell, column) => {
    if (typeof cell !== "string") return cleanNumber(cell, inventor);
    if (isContact) return sampleText.invented(cell, "contact", inventor);
    const use = place === "product" ? uses[column] : undefined;
    return asUsed[use ?? "names"](cleanText(cell, place, inventor));
  });
};

const usual =
  /precio|codigo|cod\b|descripcion|detalle|articulo|producto|unidad|bulto|lista|marca|neto|final|iva|oferta|sugerido|cantidad/;
const twoNames = /^\p{Lu}[\p{L}'.-]*(?:\s+\p{Lu}[\p{L}'.-]*){1,3}$/u;

// What a cell said, inside an explanation: a title or a value stays; what looks like somebody's name does not.
const cleanQuoted = (text: string, inventor: SampleInventor): string =>
  twoNames.test(text.trim()) && !usual.test(foldCell(text))
    ? sampleText.invented(text, "note", inventor)
    : sampleText.kept(text, inventor);

export const cleanReason = (reason: string, inventor: SampleInventor): string =>
  reason.replace(/«([^»]*)»/g, (_, quoted: string) => `«${cleanQuoted(quoted, inventor)}»`);

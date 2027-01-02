// RNF-22 ADR-0067 §9: the cells of a supplier's sheet as the AI gets them: with their products and prices, and nobody's contact. A phone or a CUIT
// may be kept as a number, and a person may be named over the table, under it or in a column of its own.
import type { SheetCell } from "@backend/app/readBook";
import type { SampleInventor } from "@backend/app/sampleInventor";
import { sampleText } from "@backend/app/sampleText";
import { cellText } from "../cellText";
import { isFilled } from "../recipe/cleanCell";
import { foldCell } from "../recipe/foldText";
import { isAmount, looksLikeTitles } from "../recipe/looksPriced";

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

const cleanText = (text: string, place: RowPlace | "contact", inventor: SampleInventor): string => {
  if (place === "contact") return sampleText.invented(text, "contact", inventor);
  if (isAmount(text) && text.replace(/\D/g, "").length < mostDigits) return text;
  return place === "product" || sampleText.isListNote(text)
    ? sampleText.kept(text, inventor)
    : sampleText.invented(text, "note", inventor);
};

export const cleanRow = (
  row: Row,
  { place, people }: { place: RowPlace; people: Set<number> },
  inventor: SampleInventor,
): Row => {
  const isContact = isContactRow(row);
  return row.map((cell, column) => {
    if (typeof cell === "string")
      return cleanText(cell, isContact || people.has(column) ? "contact" : place, inventor);
    return isLongNumber(cell) ? Number(inventor.digits(String(cell))) : cell;
  });
};

const personTitle =
  /^(?:contacto|vendedor|asesor|atencion|atiende|responsable|telefono|tel|cel|celular|mail|e-?mail|correo|cuit|direccion|domicilio)/;

// The columns about people, by their titles.
export const peopleColumns = (rows: Row[]): Set<number> => {
  const titles = rows.find(looksLikeTitles) ?? [];
  return new Set(titles.flatMap((title, column) => (personTitle.test(foldCell(title)) ? [column] : [])));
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

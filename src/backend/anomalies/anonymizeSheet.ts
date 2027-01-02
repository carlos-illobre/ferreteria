// ADR-0025 §3, RF-LP-02, RF-LP-17, Constitución 11.1: the sample of a sheet no parser reads, safe for a public
// issue and with the sheet's real structure. The notes that speak of the list, the column headers and the product
// rows stay; every number changes for another of the same format; contact data and every other text become
// invented values of the same form (sampleText); the sheets' names, as sampleName says. At most publicSampleRows
// (securityLimits) rows a sheet.
import type { SheetBook, SheetCell } from "@backend/app/readBook";
import { securityLimits } from "@shared/security/securityLimits";
import { sampleDigits } from "@backend/app/sampleDigits";
import { sampleInventor, type SampleInventor } from "@backend/app/sampleInventor";
import { sampleName } from "./sampleName";
import { sampleText, type TextPlace } from "@backend/app/sampleText";

type Row = SheetCell[];

// A cell that is only a number as written («$ 1.234,50», «21 %», «-3», «11-5555-0000»).
const numberLike = /^[\s$%.,+-]*\d[\d\s$%.,+-]*$/;

const isFilled = (cell: SheetCell): boolean => cell !== null && String(cell).trim() !== "";
const isText = (cell: SheetCell): cell is string =>
  typeof cell === "string" && cell.trim() !== "" && !numberLike.test(cell);
const isNumberCell = (cell: SheetCell): boolean =>
  typeof cell === "number" || (typeof cell === "string" && numberLike.test(cell));
// A phone or a document as a cell: digits and dashes only, or a whole number of seven digits or more.
const isPhoneText = (text: string): boolean =>
  /^[\d\s()+-]+$/.test(text) && text.replace(/\D/g, "").length >= 7 && !sampleText.isListNote(text);
const isPhone = (cell: SheetCell): boolean =>
  typeof cell === "number"
    ? Number.isInteger(cell) && Math.abs(cell) >= 1e6
    : cell !== null && isPhoneText(cell);
const isContactRow = (row: Row): boolean => row.some((cell) => isText(cell) && sampleText.isContact(cell));
// A product row has a price or a code that is not a phone, and no cell that starts with a contact label.
const isProductRow = (row: Row): boolean =>
  row.some((cell) => isNumberCell(cell) && !isPhone(cell)) &&
  !row.some((cell) => isText(cell) && sampleText.isLabelled(cell));
// A row of a group (brand, category): one short text alone.
const isGroupRow = (row: Row): boolean => {
  const [only, ...others] = row.filter(isFilled);
  return others.length === 0 && isText(only ?? null) && String(only).trim().split(/\s+/).length <= 5;
};

// A number cell: its digits change; written as text («11-5555-0000», «$ 1.234,50»), the same way wherever it is.
const changed = (cell: SheetCell, inventor: SampleInventor, random: () => number): SheetCell => {
  if (typeof cell === "number") return Number(sampleDigits.change(String(cell), random, true));
  return cell === null || !isNumberCell(cell) ? cell : inventor.digits(cell);
};

// The column headers: a row of texts only, at least two, that names no contact; the widest, the last of a tie (a
// list's notes go above it).
const headerIndex = (rows: Row[]): number => {
  let header = -1;
  let most = 2;
  rows.forEach((row, index) => {
    const texts = row.filter(isText).length;
    if (texts >= most && !isContactRow(row) && !row.some(isNumberCell)) [header, most] = [index, texts];
  });
  return header;
};

const placeOf = (row: Row): TextPlace => {
  if (isContactRow(row)) return "contact";
  return isGroupRow(row) ? "group" : "note";
};

const sampleRows = (rows: Row[], inventor: SampleInventor, random: () => number): Row[] => {
  const header = headerIndex(rows);
  const titles = rows[header] ?? [];
  const cellOf = (keep: (text: string, column: number) => string) => (cell: SheetCell, column: number) =>
    isText(cell) ? keep(cell, column) : changed(cell, inventor, random);
  const kept = (text: string): string => sampleText.kept(text, inventor);
  const invented = (place: TextPlace) => (text: string) => sampleText.invented(text, place, inventor);
  const note = (text: string): string => (sampleText.isListNote(text) ? kept(text) : invented("note")(text));
  // Without headers every column counts; with them, a text under no header may be anything.
  const product = (text: string, column: number): string =>
    header < 0 || isFilled(titles[column] ?? null) ? kept(text) : invented("loose")(text);
  return rows.map((row, index) => {
    if (index === header) return row.map(cellOf(kept));
    if (index < header) return row.map(cellOf(isContactRow(row) ? invented("contact") : note));
    return row.map(cellOf(isProductRow(row) ? product : invented(placeOf(row))));
  });
};

// One inventor for the whole book: a name or a phone is the same invented value in every sheet.
export const anonymizeSheet = (book: SheetBook, random: () => number = Math.random): SheetBook => {
  const inventor = sampleInventor(random);
  return book.map(({ name, rows }) => ({
    name: sampleName(name, inventor),
    rows: sampleRows(rows.slice(0, securityLimits.publicSampleRows), inventor, random),
  }));
};

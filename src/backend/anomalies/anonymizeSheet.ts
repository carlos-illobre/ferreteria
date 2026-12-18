// ADR-0025 §3, RF-LP-02, RF-LP-17, Constitución 11.1: the sample of a sheet no parser reads, safe for a public
// issue. It keeps the notes above the headers that speak of the list, the column headers and the product rows;
// every number changes for another of the same format; contact data and every other text become MASK. At most 50
// rows a sheet.
import type { SheetBook, SheetCell } from "@backend/app/readBook";

export const SAMPLE_ROWS = 50;
export const MASK = "[quitado]";

type Row = SheetCell[];

// A cell that is only a number as written («$ 1.234,50», «21 %», «-3»): its digits change; any other text stays.
const numberLike = /^[\s$%.,+-]*\d[\d\s$%.,+-]*$/;
// Phones, CUIT/CUIL/DNI: seven digits or more, maybe split by spaces, dots, dashes or brackets. A date is not one.
const digitRun = /\+?\(?\d(?:[\s.()-]{0,2}\d){6,}/g;
const date = /^\d{1,2}([-/.])\d{1,2}\1\d{2,4}$/;
const contactWord =
  /(?<![\p{L}\d])(?:contacto|vendedora?|asesora?|atenci[oó]n|atte|tels?|tel[eé]fonos?|cel|celular|whats ?app|wsp|fax|e-?mail|mail|correo|web|cuit|cuil|dni|direcci[oó]n|domicilio|avenida|avda|av|calle)(?![\p{L}\d])/iu;
const email = /[\p{L}\d._%+-]+@[\p{L}\d-]+\.[\p{L}\d.-]+/u;
const web = /(?:https?:\/\/|www\.)\S/iu;
// What a note above the headers may say to stay (date, VAT, validity): any other note may name a person.
const listWord =
  /(?<!\p{L})(?:lista|precio|iva|neto|final|vigen|fecha|actualiz|oferta|descuento|bonific|moneda|peso|d[oó]lar|al[ií]cuota)/iu;

// Another digit, never the same; the first digit is never 0, so the number keeps its length.
const otherDigit = (digit: string, isFirst: boolean, random: () => number): string => {
  const options = [..."0123456789"].filter((each) => each !== digit && !(isFirst && each === "0"));
  return options[Math.floor(random() * options.length)] as string;
};

// In a number cell no digit becomes 0: a last decimal 0 would vanish and change its format.
const changeDigits = (text: string, random: () => number, isNumber = false): string => {
  const first = text.search(/\d/);
  return text.replace(/\d/g, (digit, at: number) => otherDigit(digit, isNumber || at === first, random));
};

const isFilled = (cell: SheetCell): boolean => cell !== null && String(cell).trim() !== "";
const isText = (cell: SheetCell): cell is string =>
  typeof cell === "string" && cell.trim() !== "" && !numberLike.test(cell);
const isNumberCell = (cell: SheetCell): boolean =>
  typeof cell === "number" || (typeof cell === "string" && numberLike.test(cell));
// A phone or a document as a cell: digits and dashes only, or a whole number of seven digits or more.
const isPhoneText = (text: string): boolean =>
  /^[\d\s()+-]+$/.test(text) && text.replace(/\D/g, "").length >= 7 && !date.test(text.trim());
const isPhone = (cell: SheetCell): boolean =>
  typeof cell === "number"
    ? Number.isInteger(cell) && Math.abs(cell) >= 1e6
    : cell !== null && isPhoneText(cell);
const isContact = (text: string): boolean => [contactWord, email, web].some((pattern) => pattern.test(text));
const isContactRow = (row: Row): boolean => row.some((cell) => isText(cell) && isContact(cell));
// A product row has a price or a code that is not a phone, and nothing that names a contact.
const isProductRow = (row: Row): boolean =>
  !isContactRow(row) && row.some((cell) => isNumberCell(cell) && !isPhone(cell));

const redact = (text: string): string => text.replace(digitRun, (run) => (date.test(run) ? run : MASK));

const kept =
  (random: () => number) =>
  (cell: SheetCell): SheetCell => {
    if (typeof cell === "number") return Number(changeDigits(String(cell), random, true));
    if (cell === null || isText(cell)) return cell === null ? null : redact(cell);
    return changeDigits(cell, random);
  };

const masked = (cell: SheetCell): SheetCell => (isFilled(cell) ? MASK : cell);

const noted =
  (keep: (cell: SheetCell) => SheetCell) =>
  (cell: SheetCell): SheetCell => {
    if (isText(cell)) return listWord.test(cell) || date.test(cell.trim()) ? redact(cell) : MASK;
    return isPhone(cell) ? MASK : keep(cell);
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

const sampleRows = (rows: Row[], random: () => number): Row[] => {
  const header = headerIndex(rows);
  const keep = kept(random);
  const note = noted(keep);
  const titles = rows[header] ?? [];
  // Without headers every column counts; with them, a text under no header may be anything.
  const isHeaded = (column: number): boolean => header < 0 || isFilled(titles[column] ?? null);
  const product = (cell: SheetCell, column: number): SheetCell =>
    !isText(cell) || isHeaded(column) ? keep(cell) : MASK;
  return rows.map((row, index) => {
    if (index === header) return row.map(keep);
    if (index < header) return row.map(isContactRow(row) ? masked : note);
    return row.map(isProductRow(row) ? product : masked);
  });
};

export const anonymizeSheet = (book: SheetBook, random: () => number = Math.random): SheetBook =>
  book.map(({ name, rows }) => ({ name, rows: sampleRows(rows.slice(0, SAMPLE_ROWS), random) }));

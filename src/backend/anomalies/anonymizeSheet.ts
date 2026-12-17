// ADR-0025 §3, RF-LP-17: the sample of a sheet no parser reads, safe for a public issue: the same sheets, headers and
// texts; every number changed for another of the same format (each digit for another one); at most 50 rows a sheet.
import type { SheetBook, SheetCell } from "@backend/app/readBook";

export const SAMPLE_ROWS = 50;

// A cell that is only a number as written («$ 1.234,50», «21 %», «-3»): its digits change; any other text stays.
const numberLike = /^[\s$%.,+-]*\d[\d\s$%.,+-]*$/;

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

const anonymizeCell = (cell: SheetCell, random: () => number): SheetCell => {
  if (typeof cell === "number") return Number(changeDigits(String(cell), random, true));
  return cell !== null && numberLike.test(cell) ? changeDigits(cell, random) : cell;
};

export const anonymizeSheet = (book: SheetBook, random: () => number = Math.random): SheetBook =>
  book.map(({ name, rows }) => ({
    name,
    rows: rows.slice(0, SAMPLE_ROWS).map((row) => row.map((cell) => anonymizeCell(cell, random))),
  }));

// ADR-0025 §1: what every supplier's parser in lists/parsers/ fulfils. recognize() has no effects and says
// whether the file is this supplier's format; parse() reads it into the common model (ParsedList). Both get the
// spreadsheet as plain cells (SheetBook), so a parser and its anonymised sample test know nothing of SheetJS.
import type { ParsedList } from "./parsedList";

// The cells of each sheet of the file, as read: text, a number, or empty.
export type SheetBook = { name: string; rows: (string | number | null)[][] }[];

export interface ParserContract {
  // Stable: it names the format in parser_vat and supplier_sheet (RF-LP-06).
  id: string;
  recognize: (book: SheetBook, fileName: string) => boolean;
  parse: (book: SheetBook, fileName: string) => ParsedList;
}

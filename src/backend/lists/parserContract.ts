// ADR-0025 §1: what every supplier's parser in lists/parsers/ fulfils. recognize() has no effects and says
// whether the file is this supplier's format; parse() reads it into the common model (ParsedList). Both get the
// spreadsheet as plain cells (SheetBook), so a parser and its anonymised sample test know nothing of SheetJS.
import type { SheetBook } from "@backend/app/readBook";
import type { ParsedList } from "./parsedList";

export interface ParserContract {
  // Stable: it names the format in parser_vat and supplier_sheet (RF-LP-06).
  id: string;
  // The title of its column of codes, as the supplier writes it in the header («Producto_id»). In a .csv or a web page
  // everything is text, and any other column that looks like numbers is read as numbers: without this, «1.10» and «1.1»
  // would be one product.
  codeTitle: string;
  // The titles of its table, all of them, and its other tabs, as the supplier writes them: anything else is asked about when it is the
  // only reading (RF-LP-21).
  titles: readonly string[];
  otherTabs: readonly string[];
  recognize: (book: SheetBook, fileName: string) => boolean;
  parse: (book: SheetBook, fileName: string) => ParsedList;
}

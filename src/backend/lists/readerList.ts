// ADR-0067 §6: the old readers (parsers/) no longer import: of the suppliers they know, they are the second reading, in the place of a
// second recipe. Without them, this file goes too.
import type { SheetBook } from "@backend/app/readBook";
import { cellText } from "./cellText";
import type { ParsedList } from "./parsedList";
import type { ParserContract } from "./parserContract";
import { parsers } from "./parsers";

// Its tables from their titles on: a line more over them changes nothing of what is under. What those lines say is asked about apart.
const fromTitles = (book: SheetBook, { titles }: ParserContract): SheetBook =>
  book.map((sheet) => {
    const at = sheet.rows.findIndex((cells) => {
      const own = new Set(cells.map(cellText));
      return titles.every((title) => own.has(title));
    });
    return at > 0 ? { ...sheet, rows: sheet.rows.slice(at) } : sheet;
  });

// null: none knows it, or the one that does fails: then there is no second reading, and nothing is imported.
export const readerList = (
  book: SheetBook,
  fileName: string,
): { formatId: string; list: ParsedList; format: ParserContract } | null => {
  try {
    const [found] = parsers.flatMap((format) => {
      const own = format.recognize(book, fileName) ? book : fromTitles(book, format);
      return format.recognize(own, fileName) ? [{ format, own }] : [];
    });
    return found
      ? { formatId: found.format.id, list: found.format.parse(found.own, fileName), format: found.format }
      : null;
  } catch {
    return null;
  }
};

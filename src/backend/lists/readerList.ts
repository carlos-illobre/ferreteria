// ADR-0067 §6: the old readers (parsers/) no longer import: of the suppliers they know, they are the second reading, in the place of a
// second recipe. Without them, this file goes too.
import type { SheetBook } from "@backend/app/readBook";
import type { ParsedList } from "./parsedList";
import { parsers } from "./parsers";

// null: none knows it, or the one that does fails: then there is no second reading, and nothing is imported.
export const readerList = (
  book: SheetBook,
  fileName: string,
): { formatId: string; list: ParsedList } | null => {
  try {
    const parser = parsers.find((one) => one.recognize(book, fileName));
    return parser ? { formatId: parser.id, list: parser.parse(book, fileName) } : null;
  } catch {
    return null;
  }
};

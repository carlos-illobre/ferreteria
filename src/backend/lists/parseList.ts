// RF-LP-10 RF-AN-03: a supplier's file read by its parser, with the rows the file lost before the parser saw them (readBook)
// among the unread ones, so nobody takes them for products that are gone.
import type { SheetBook } from "@backend/app/readBook";
import type { ParsedList } from "./parsedList";
import type { ParserContract } from "./parserContract";

export const parseList = (parser: ParserContract, book: SheetBook, fileName: string): ParsedList => {
  const list = parser.parse(book, fileName);
  const lost = book.reduce((sum, { lostRows = 0 }) => sum + lostRows, 0);
  return { ...list, unreadRows: list.unreadRows + lost };
};

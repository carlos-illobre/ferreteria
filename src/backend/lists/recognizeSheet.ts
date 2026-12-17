// CU-04 step 2 and alternative flows, RF-LP-02, RF-LP-03: every registered parser is tried; the file is read only
// when exactly one recognises it.
import type { SheetBook } from "@backend/app/readBook";
import type { ParserContract } from "./parserContract";
import { parsers } from "./parsers";

export type Recognized =
  { kind: "one"; parser: ParserContract } | { kind: "none" } | { kind: "two"; parserIds: string[] };

export const recognizeSheet = (book: SheetBook, fileName: string): Recognized => {
  const found = parsers.filter((parser) => parser.recognize(book, fileName));
  const [only] = found;
  if (found.length > 1) return { kind: "two", parserIds: found.map(({ id }) => id) };
  return only ? { kind: "one", parser: only } : { kind: "none" };
};

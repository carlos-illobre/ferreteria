// CU-10 RF-VE-05 RF-GE-09, ADR-0034 §9: the sales of the page put on the sheet as they are read, always at its end, so nothing over
// them moves. Once read again they give way to the new ones, but not one the person worked on: it stays, and the same line of
// the page is not added twice. What a person typed or already had is never touched.
import type { NotebookLine } from "@shared/sales/types";
import type { Customer } from "@shared/sell/types";
import { readSale, type Paper, type PaperLine, type PaperSale } from "./createPaper";

const asText = (sale: PaperSale): string => JSON.stringify(sale);

const writtenOf = (sale: PaperSale): string | undefined => sale.lines.find(({ page }) => page)?.page?.written;

interface Split {
  // As they were read, to be replaced.
  untouched: Set<number>;
  // How the page wrote the ones the person worked on.
  worked: (string | undefined)[];
}

const splitSeen = (paper: Paper): Split => {
  const read = new Map(paper.seen.value.map(({ id, text }) => [id, text]));
  const there = paper.sales.value.filter(({ id }) => read.has(id));
  const isUntouched = (sale: PaperSale): boolean => asText(sale) === read.get(sale.id);
  return {
    untouched: new Set(there.filter(isUntouched).map(({ id }) => id)),
    worked: there.filter((sale) => !isUntouched(sale)).map(writtenOf),
  };
};

// Takes one out; false: it was not there.
const take = (all: (string | undefined)[], one: string): boolean => {
  const at = all.indexOf(one);
  if (at >= 0) all.splice(at, 1);
  return at >= 0;
};

const without = (paper: Paper, ids: Set<number>): void => {
  paper.sales.value = paper.sales.value.filter(({ id }) => !ids.has(id));
  paper.seen.value = paper.seen.value.filter(({ id }) => !ids.has(id));
};

// At the end of the sheet, or in its place if it is there.
const put = (paper: Paper, sale: PaperSale): void => {
  const { sales, seen } = paper;
  const isThere = sales.value.some(({ id }) => id === sale.id);
  sales.value = isThere
    ? sales.value.map((one) => (one.id === sale.id ? sale : one))
    : [...sales.value, sale];
  seen.value = [...seen.value.filter(({ id }) => id !== sale.id), { id: sale.id, text: asText(sale) }];
};

// The same boxes: only what changed is drawn again. A sale just read has one line.
const inPlaceOf = (sale: PaperSale, place: PaperSale | undefined): PaperSale => {
  if (!place) return sale;
  const [{ id }] = place.lines as [PaperLine];
  return { ...sale, id: place.id, lines: sale.lines.map((line) => ({ ...line, id })) };
};

export interface PageOnSheet {
  add: (line: NotebookLine) => void;
  // The whole page, which is what counts.
  settle: (lines: NotebookLine[]) => void;
}

export const pageOnSheet = (paper: Paper, customers: Customer[]): PageOnSheet => {
  const saleOf = (line: NotebookLine): PaperSale =>
    readSale(line, customers.find(({ id }) => id === line.customerId)?.invoiceType ?? "B");
  // What the try before left goes with the first line of this one: until then it may still fail and leave it all there.
  let worked: Split["worked"] | null = null;
  const begin = (): Split["worked"] => {
    if (worked) return worked;
    const split = splitSeen(paper);
    without(paper, split.untouched);
    return (worked = split.worked);
  };
  return {
    add: (line) => {
      if (!take(begin(), line.written)) put(paper, saleOf(line));
    },
    settle: (lines) => {
      begin();
      const split = splitSeen(paper);
      const places = paper.sales.value.filter(({ id }) => split.untouched.has(id));
      for (const line of lines)
        if (!take(split.worked, line.written)) put(paper, inPlaceOf(saleOf(line), places.shift()));
      without(paper, new Set(places.map(({ id }) => id)));
    },
  };
};

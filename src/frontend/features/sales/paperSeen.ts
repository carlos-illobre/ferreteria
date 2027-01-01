// CU-10 RF-VE-05 RF-GE-09, ADR-0034 §9: the sales of the page put on the sheet as they are read, always at its end, so nothing over
// them moves. Read again after a cut (the same photo or another of the same page), each line that was there before gives its place to
// the new one (paperTwins), but not one the person corrected, nor one they took out, which does not come back. Until the whole page is
// read nothing of the try before goes: a second cut leaves no fewer. What a person typed or already had is never touched.
import type { NotebookLine } from "@shared/sales/types";
import type { Customer } from "@shared/sell/types";
import { readSale, type Paper, type PaperLine, type PaperSale, type SeenSale } from "./createPaper";
import { mayBeRepeated, type PlacedLine, sureTwins } from "./paperTwins";

const asText = (sale: PaperSale): string => JSON.stringify(sale);

// The ones of the page still on the sheet.
export const seenOnSheet = ({ sales, seen }: Paper): SeenSale[] => {
  const there = new Set(sales.value.map(({ id }) => id));
  return seen.value.filter(({ id }) => there.has(id));
};

// The same boxes: only what changed is drawn again. A sale just read has one line.
const inPlaceOf = (sale: PaperSale, place: PaperSale): PaperSale => {
  const [{ id }] = place.lines as [PaperLine];
  return { ...sale, id: place.id, lines: sale.lines.map((line) => ({ ...line, id })) };
};

// As the page has them, each in a place where one of them was.
const inPageOrder = ({ sales, seen }: Paper): void => {
  const places = new Map(seen.value.map(({ id, at }) => [id, at]));
  const placeOf = ({ id }: PaperSale): number => places.get(id) as number;
  const ofPage = sales.value.filter(({ id }) => places.has(id)).sort((a, b) => placeOf(a) - placeOf(b));
  sales.value = sales.value.map((sale) => (places.has(sale.id) ? (ofPage.shift() as PaperSale) : sale));
};

// In the boxes they have, or under everything; the ones gone, out.
const draw = (paper: Paper, shown: Map<number, PaperSale>, gone: Set<number>): void => {
  const sales = paper.sales.value.filter(({ id }) => shown.has(id) || !gone.has(id));
  const there = new Set(sales.map(({ id }) => id));
  paper.sales.value = [
    ...sales.map((sale) => shown.get(sale.id) ?? sale),
    ...[...shown.values()].filter(({ id }) => !there.has(id)),
  ];
};

// What the tries before left: each one, and the sales nobody touched since, by their id.
const readBefore = (paper: Paper) => {
  const texts = new Map(paper.seen.value.map(({ id, text }) => [id, text]));
  const untouched = paper.sales.value.filter((sale) => texts.get(sale.id) === asText(sale));
  return { before: paper.seen.value, untouched: new Map(untouched.map((sale) => [sale.id, sale])) };
};

export interface PageOnSheet {
  add: (line: NotebookLine) => void;
  // It broke, or was stopped: what came stays with what was there.
  cut: () => void;
  // The whole page, which is what counts.
  settle: (lines: NotebookLine[]) => void;
}

export const pageOnSheet = (paper: Paper, customers: Customer[]): PageOnSheet => {
  const { before, untouched } = readBefore(paper);
  const lines: NotebookLine[] = [];
  // The boxes of this reading, by their place in the page.
  const boxes: PaperSale[] = [];
  const saleOf = (line: NotebookLine): PaperSale =>
    readSale(line, customers.find(({ id }) => id === line.customerId)?.invoiceType ?? "B");
  const boxAt = (at: number, sale: PaperSale): PaperSale => (boxes[at] ??= sale);

  const show = (read: readonly NotebookLine[], now: "reading" | "cut" | "whole"): void => {
    const twins = sureTwins(before, read);
    const isLeft = (one: SeenSale): boolean =>
      !twins.includes(one) && !(now === "whole" && untouched.has(one.id));
    const left = before.filter(isLeft);
    const shown = new Map<number, PaperSale>();
    const mark = (one: PlacedLine, twin?: SeenSale): boolean =>
      now !== "reading" && !twin && mayBeRepeated(one, left);
    const seen = read.map((line, at): SeenSale => {
      const twin = twins[at];
      const own = twin && untouched.get(twin.id);
      // Corrected or taken out by the person: theirs is the one that counts.
      if (twin && !own) return { ...twin, line, at };
      const sale = saleOf(line);
      const placed = { ...inPlaceOf(sale, own ?? boxAt(at, sale)), mayRepeat: mark({ line, at }, twin) };
      shown.set(placed.id, placed);
      return { id: placed.id, text: asText(placed), line, at };
    });
    const gone = [...Object.values(boxes).map(({ id }) => id), ...(now === "whole" ? untouched.keys() : [])];
    draw(paper, shown, new Set(gone));
    paper.seen.value = [...left, ...seen];
    if (now === "whole") inPageOrder(paper);
  };
  return {
    add: (line) => {
      lines.push(line);
      show(lines, "reading");
    },
    cut: () => show(lines, "cut"),
    settle: (whole) => show(whole, "whole"),
  };
};

// CU-10 RF-VE-05 RF-GE-09, ADR-0034 §9: the sales of the notebook page on the sheet, as they are read (domain/LiveReading).
import type { NotebookLine } from "@shared/sales/types";
import type { Customer } from "@shared/sell/types";
import { type PaperOnSheet, paperOnSheet, type Sheet } from "@domain/LiveReading/paperOnSheet";
import { seenOnSheet } from "@domain/LiveReading/seenOnSheet";
import { readSale, type Paper, type PaperLine, type PaperSale, type SeenSale } from "./createPaper";

const sheetOf = ({ sales, seen }: Paper): Sheet<NotebookLine, PaperSale> => ({ rows: sales, seen });

// The ones of the page still on the sheet.
export const seenSales = (paper: Paper): SeenSale[] => seenOnSheet(sheetOf(paper));

// A sale just read has one line.
const inPlaceOf = (sale: PaperSale, place: PaperSale): PaperSale => {
  const [{ id }] = place.lines as [PaperLine];
  return { ...sale, id: place.id, lines: sale.lines.map((line) => ({ ...line, id })) };
};

export const pageOnSheet = (paper: Paper, customers: Customer[]): PaperOnSheet<NotebookLine> =>
  paperOnSheet({
    ...sheetOf(paper),
    photo: paper.file.value as Blob,
    rowOf: (line) => readSale(line, customers.find(({ id }) => id === line.customerId)?.invoiceType ?? "B"),
    inPlaceOf,
  });

// CU-10 RF-VE-05 RF-GE-09
import type { Customer } from "@shared/sell/types";
import { readNotebookPage, takeNotebookPhoto } from "./api";
import { paperLine, paperSale, readSale, type Paper, type PaperLine, type PaperSale } from "./createPaper";

const mapSale = (paper: Paper, saleId: number, change: (sale: PaperSale) => PaperSale): void => {
  paper.sales.value = paper.sales.value.map((sale) => (sale.id === saleId ? change(sale) : sale));
};

export const setSale = (paper: Paper, saleId: number, patch: Partial<PaperSale>): void =>
  mapSale(paper, saleId, (sale) => ({ ...sale, ...patch }));

// The customer brings its invoice type (A for a company).
export const setCustomer = (paper: Paper, saleId: number, customer: Customer | null): void =>
  setSale(paper, saleId, { customerId: customer?.id ?? null, invoiceType: customer?.invoiceType ?? "B" });

export const setLine = (paper: Paper, ids: [number, number], patch: Partial<PaperLine>): void =>
  mapSale(paper, ids[0], (sale) => ({
    ...sale,
    lines: sale.lines.map((line) => (line.id === ids[1] ? { ...line, ...patch } : line)),
  }));

// «Otro producto en esta venta»: one more line in the same sale.
export const addLine = (paper: Paper, saleId: number): void =>
  mapSale(paper, saleId, (sale) => ({ ...sale, lines: [...sale.lines, paperLine()] }));

export const removeLine = (paper: Paper, ids: [number, number]): void =>
  mapSale(paper, ids[0], (sale) => ({ ...sale, lines: sale.lines.filter(({ id }) => id !== ids[1]) }));

export const addSale = (paper: Paper): void => {
  paper.sales.value = [...paper.sales.value, paperSale()];
};

// Without sales, one empty stays to fill in.
export const removeSale = (paper: Paper, saleId: number): void => {
  const left = paper.sales.value.filter(({ id }) => id !== saleId);
  paper.sales.value = left.length ? left : [paperSale()];
};

const isEmpty = (sale: PaperSale): boolean => sale.lines.every(({ product }) => !product.trim());

// The photo of the notebook page fills the sheet: the empty sales give way to the ones read. A reading
// that fails leaves «No se pudo leer la foto» and the sheet as it was (RF-GE-09).
export const readPhoto = async (paper: Paper, customers: Customer[]): Promise<void> => {
  paper.page.value = takeNotebookPhoto();
  paper.photo.value = "reading";
  const page = await readNotebookPage(paper.page.value).catch(() => null);
  if (!page) {
    paper.photo.value = "failed";
    return;
  }
  const invoiceOf = (id: string | null): "A" | "B" => customers.find((c) => c.id === id)?.invoiceType ?? "B";
  paper.sales.value = [
    ...paper.sales.value.filter((sale) => !isEmpty(sale)),
    ...page.lines.map((line) => readSale(line, invoiceOf(line.customerId))),
  ];
  paper.photo.value = "read";
};

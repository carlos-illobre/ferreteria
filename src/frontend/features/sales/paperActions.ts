// CU-10 RF-VE-05 RF-VE-16 RF-VE-17
import type { Customer } from "@shared/sell/types";
import { paperLine, paperSale, type Paper, type PaperLine, type PaperSale } from "./createPaper";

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

// What a person picks is what is remembered for how the page said it (RF-VE-17).
export const pickProduct = (
  paper: Paper,
  ids: [number, number],
  { id, name }: { id: string; name: string },
): void => setLine(paper, ids, { product: name, productId: id, match: null, isPicked: true });

// Typed again: nothing is chosen until one is picked.
export const typeProduct = (paper: Paper, ids: [number, number], product: string): void =>
  setLine(paper, ids, { product, productId: null, match: null, isPicked: false });

// «Está bien»: the one chosen by its likeness is the one.
export const confirmProduct = (paper: Paper, ids: [number, number]): void =>
  setLine(paper, ids, { match: null, isPicked: true });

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

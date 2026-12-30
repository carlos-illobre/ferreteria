// CU-15 CU-18: the form of a fixed cost, filled by hand or from the receipt's photo.
import type { ReceiptReading } from "@shared/expenses/receiptReadingSchema";
import type { FormProblem } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
import type { AddCost } from "@shared/expenses/types";

// What a receipt says, its file's name, and the reading to confirm or discard (null in mocks mode).
export type ReceiptData = ReceiptReading & { receiptName: string; readingId: string | null };

export interface CostForm {
  category: string;
  name: string;
  paidOn: string;
  // Whole pesos; null while the field is empty.
  amount: number | null;
  isRecurring: boolean;
  receiptName: string | null;
}

// The receipt read and the form as it left it, to know if the user corrected it (ADR-0024).
export interface ReceiptRead {
  data: ReceiptData;
  filled: CostForm;
}

export interface CostFormState {
  form: CostForm;
  patch: (change: Partial<CostForm>) => void;
  // What a receipt says fills the form; the user checks it.
  fill: (data: ReceiptData) => void;
  // The receipt taken out: what was read stays, to correct it by hand; its reading is discarded.
  removeReceipt: () => void;
  toCost: () => AddCost;
}

// The «Anotar un costo fijo» form: «Servicios» and today to start with.
export const blankCostForm = (today: string): CostForm => ({
  category: "Servicios",
  name: "",
  paidOn: today,
  amount: null,
  isRecurring: false,
  receiptName: null,
});

// What was read replaces what is there; a field not read, or a category not of Administración's, keeps it.
const categoryOf = (form: CostForm, { category }: ReceiptData, categories: string[]): string =>
  category !== null && categories.includes(category) ? category : form.category;

export const filledForm = (form: CostForm, data: ReceiptData, categories: string[]): CostForm => ({
  ...form,
  category: categoryOf(form, data, categories),
  name: data.name ?? form.name,
  amount: data.amount ?? form.amount,
  paidOn: data.paidOn ?? form.paidOn,
  receiptName: data.receiptName,
});

// RF-GE-14: saved with what it was and how much.
export const costProblems = (form: CostForm): FormProblem[] => [
  ...(form.name.trim() ? [] : [{ id: "cost-name", name: "«Qué fue»" }]),
  ...((form.amount ?? 0) > 0 ? [] : [{ id: "cost-amount", name: "el monto" }]),
];

const isCorrected = (form: CostForm, { filled }: ReceiptRead): boolean =>
  form.name.trim() !== filled.name.trim() ||
  (["category", "paidOn", "amount"] as const).some((field) => form[field] !== filled[field]);

// What is saved; with the reading of its receipt (RF-GE-07) and whether the user corrected it.
export const costOfForm = (form: CostForm, read: ReceiptRead | null): AddCost => ({
  ...form,
  name: form.name.trim(),
  amount: form.amount ?? 0,
  reading: read?.data.readingId
    ? { readingId: read.data.readingId, isCorrected: isCorrected(form, read) }
    : null,
});

import { useState } from "preact/hooks";
import type { ReceiptData } from "./api";
import type { NewCost } from "./expensesActions";

export interface CostForm {
  category: string;
  name: string;
  paidOn: string;
  // Whole pesos; null while the field is empty.
  amount: number | null;
  isRecurring: boolean;
  receiptName: string | null;
}

export interface CostFormState {
  form: CostForm;
  patch: (change: Partial<CostForm>) => void;
  // What a receipt says fills the form; the user checks it.
  fill: (data: ReceiptData) => void;
  canSave: boolean;
  toCost: () => NewCost;
}

// The «Anotar un costo fijo» form: «Servicios» and today to start with (docs/ux/maqueta expenses).
export const useCostForm = (today: string): CostFormState => {
  const [form, setForm] = useState<CostForm>({
    category: "Servicios",
    name: "",
    paidOn: today,
    amount: null,
    isRecurring: false,
    receiptName: null,
  });
  const patch = (change: Partial<CostForm>): void => setForm((current) => ({ ...current, ...change }));
  const amount = form.amount ?? 0;
  return {
    form,
    patch,
    fill: patch,
    canSave: Boolean(form.name.trim()) && amount > 0,
    toCost: () => ({ ...form, name: form.name.trim(), amount }),
  };
};

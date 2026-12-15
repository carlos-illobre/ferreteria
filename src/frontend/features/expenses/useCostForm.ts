import { useState } from "preact/hooks";
import { formatThousands } from "@lib/format/formatThousands";
import type { ReceiptData } from "./api";
import type { NewCost } from "./expensesActions";

export interface CostForm {
  category: string;
  name: string;
  paidOn: string;
  // As typed, with the thousands dots («24.600»).
  amount: string;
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

const pesos = (amount: string): number => Number(amount.replace(/\D/g, "")) || 0;

// The «Anotar un costo fijo» form: «Servicios» and today to start with (docs/ux/maqueta expenses).
export const useCostForm = (today: string): CostFormState => {
  const [form, setForm] = useState<CostForm>({
    category: "Servicios",
    name: "",
    paidOn: today,
    amount: "",
    isRecurring: false,
    receiptName: null,
  });
  const patch = (change: Partial<CostForm>): void => setForm((current) => ({ ...current, ...change }));
  return {
    form,
    patch,
    fill: (data) => patch({ ...data, amount: formatThousands(data.amount) }),
    canSave: Boolean(form.name.trim()) && pesos(form.amount) > 0,
    toCost: () => ({ ...form, name: form.name.trim(), amount: pesos(form.amount) }),
  };
};

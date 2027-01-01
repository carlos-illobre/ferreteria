// CU-15 CU-18 RF-RE-03 RF-GE-07 RF-GE-09, ADR-0034 §9: the window of a fixed cost: its form, and the receipt that fills it, seen while it is read.
import { signal, type Signal } from "@preact/signals";
import { formReading, type FormReading } from "@domain/LiveReading/formReading";
import type { AddCost } from "@shared/expenses/types";
import { discardReading, readReceipt } from "./api";
import {
  blankCostForm,
  type CostForm,
  costOfForm,
  type FilledField,
  filledForm,
  type ReceiptData,
  type ReceiptRead,
} from "./costForm";

export interface CostFormStore {
  form: Signal<CostForm>;
  reading: FormReading<File, ReceiptData>;
  patch: (change: Partial<CostForm>) => void;
  // A receipt given: it fills the form, but what is typed from now on.
  take: (file: File) => void;
  // The receipt taken out: what was read stays, to correct it by hand; its reading is discarded.
  removeReceipt: () => void;
  toCost: () => AddCost;
  // Closed: what was not saved is discarded.
  end: (isSaved?: boolean) => void;
}

const fields: FilledField[] = ["category", "name", "amount", "paidOn"];

export const createCostForm = (today: string, categories: string[]): CostFormStore => {
  const form = signal(blankCostForm(today));
  const typed = new Set<FilledField>();
  let read: ReceiptRead | null = null;
  const reading = formReading<File, ReceiptData>({
    read: readReceipt,
    discard: discardReading,
    onRead: (data) => {
      read = { data, filled: filledForm(form.value, data, { categories }) };
      form.value = filledForm(form.value, data, { categories, kept: typed });
    },
  });
  const end = (isSaved?: boolean): void => {
    reading.leave(isSaved);
    read = null;
  };
  return {
    ...{ form, reading, end },
    patch: (change) => {
      for (const field of fields) if (field in change) typed.add(field);
      form.value = { ...form.value, ...change };
    },
    take: (file) => {
      typed.clear();
      void reading.read(file);
    },
    removeReceipt: () => {
      end();
      form.value = { ...form.value, receiptName: null };
    },
    toCost: () => costOfForm(form.value, read),
  };
};

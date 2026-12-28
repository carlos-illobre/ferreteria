// CU-15 RF-RE-03 RNF-08 RF-GE-07
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, Overlay, OverlayFoot } from "@modules/ui-kit/client/ui/index";
import { discardReading } from "../api";
import {
  blankCostForm,
  canSaveCost,
  costOfForm,
  filledForm,
  type CostForm as Form,
  type CostFormState,
  type ReceiptRead,
} from "../costForm";
import { useExpenses } from "../useExpenses";
import { CostForm } from "./CostForm";

export interface AddCostDialogProps {
  onClose: () => void;
}

// RF-GE-07: a receipt read and not saved is discarded, so its photo is deleted.
const discard = (read: ReceiptRead | null): void => {
  if (read?.data.readingId) void discardReading(read.data.readingId).catch(() => undefined);
};

// The form and the receipt read, if any.
const useCostForm = (today: string, categories: string[]): CostFormState & { read: ReceiptRead | null } => {
  const [form, setForm] = useState<Form>(() => blankCostForm(today));
  const [read, setRead] = useState<ReceiptRead | null>(null);
  return {
    form,
    read,
    patch: (change) => setForm((current) => ({ ...current, ...change })),
    fill: (data) => {
      const filled = filledForm(form, data, categories);
      setForm(filled);
      setRead({ data, filled });
    },
    removeReceipt: () => {
      discard(read);
      setRead(null);
      setForm((current) => ({ ...current, receiptName: null }));
    },
    canSave: canSaveCost(form),
    toCost: () => costOfForm(form, read),
  };
};

// «Anotar un costo fijo» (taxes paid too): the receipt, optional, fills the form by itself; without it,
// by hand. Saving needs what it was and the amount.
export const AddCostDialog = ({ onClose }: AddCostDialogProps): JSX.Element => {
  const expenses = useExpenses();
  const state = useCostForm(expenses.data.today, expenses.data.categories);
  const close = (): void => {
    discard(state.read);
    onClose();
  };
  const save = (): void => {
    if (!state.canSave) return;
    onClose();
    expenses.add(state.toCost());
  };
  const foot = (
    <OverlayFoot back={{ onClick: close }}>
      <Button data-shortcut="window.main" variant="soft" isDisabled={!state.canSave} onClick={save}>
        Guardar
      </Button>
    </OverlayFoot>
  );
  return (
    <Overlay title="Anotar un costo fijo" icon="wallet" foot={foot} onClose={close}>
      <CostForm state={state} onSave={save} />
    </Overlay>
  );
};

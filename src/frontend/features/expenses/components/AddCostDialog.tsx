// CU-15 RF-RE-03 RNF-08 RF-GE-07
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { FormDialog } from "@modules/ui-kit/client/ui/index";
import { costProblems } from "../costForm";
import { createCostForm } from "../createCostForm";
import { useExpenses } from "../useExpenses";
import { CostForm } from "./CostForm";

export interface AddCostDialogProps {
  onClose: () => void;
}

// «Anotar un costo fijo» (taxes paid too): the receipt, optional, fills the form by itself; without it,
// by hand. Saving needs what it was and the amount. Closed without saving, a receipt read is discarded (RF-GE-07).
export const AddCostDialog = ({ onClose }: AddCostDialogProps): JSX.Element => {
  const expenses = useExpenses();
  const [cost] = useState(() => createCostForm(expenses.data.today, expenses.data.categories));
  const close = (): void => {
    cost.end();
    onClose();
  };
  const save = (): void => {
    const added = cost.toCost();
    cost.end(true);
    onClose();
    expenses.add(added);
  };
  return (
    <FormDialog
      {...{ title: "Anotar un costo fijo", icon: "wallet" }}
      problems={costProblems(cost.form.value)}
      onSave={save}
      onClose={close}
    >
      <CostForm cost={cost} onSave={save} />
    </FormDialog>
  );
};

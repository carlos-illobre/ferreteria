// CU-15 RF-RE-03 RNF-08
import type { JSX } from "preact";
import { Button, Overlay } from "@lib/ui/index";
import { useCostForm } from "../useCostForm";
import { useExpenses } from "../useExpenses";
import { CostForm } from "./CostForm";
import styles from "./AddCostDialog.module.css";

export interface AddCostDialogProps {
  onClose: () => void;
}

// «Anotar un costo fijo» (taxes paid too): the receipt, optional, fills the form by itself; without it,
// by hand. Saving needs what it was and the amount (docs/ux/maqueta/desktop/expenses addCost).
export const AddCostDialog = ({ onClose }: AddCostDialogProps): JSX.Element => {
  const expenses = useExpenses();
  const state = useCostForm(expenses.data.today);
  const save = (): void => {
    if (!state.canSave) return;
    onClose();
    expenses.add(state.toCost());
  };
  const foot = (
    <>
      <Button variant="plain" onClick={onClose}>
        Cancelar
      </Button>
      <span class={styles.spacer} />
      <Button variant="soft" isDisabled={!state.canSave} onClick={save}>
        Guardar
      </Button>
    </>
  );
  return (
    <Overlay title="Anotar un costo fijo" icon="wallet" foot={foot} onClose={onClose}>
      <CostForm state={state} onSave={save} />
    </Overlay>
  );
};

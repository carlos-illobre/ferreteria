// CU-15 RF-RE-03
import type { JSX } from "preact";
import { Button } from "@modules/ui-kit/client/ui/index";
import { useExpenses } from "../useExpenses";

// «Anotar un costo fijo»: at the foot of the side card on the computer, in the action bar on the phone.
export const AddCostButton = (): JSX.Element => {
  const expenses = useExpenses();
  return (
    <Button
      variant="primary"
      size="lg"
      icon="plus"
      isBlock
      data-shortcut="expenses.add"
      onClick={() => (expenses.isAdding.value = true)}
    >
      Anotar un costo fijo
    </Button>
  );
};

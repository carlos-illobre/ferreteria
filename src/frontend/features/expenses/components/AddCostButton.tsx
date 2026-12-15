// CU-15 RF-RE-03
import type { JSX } from "preact";
import { Button, Icon } from "@lib/ui/index";
import { useExpenses } from "../useExpenses";

// «Anotar un costo fijo»: at the foot of the side card on the computer, in the action bar on the phone.
export const AddCostButton = (): JSX.Element => {
  const expenses = useExpenses();
  return (
    <Button variant="primary" size="lg" isBlock onClick={() => (expenses.isAdding.value = true)}>
      <Icon name="plus" />
      Anotar un costo fijo
    </Button>
  );
};

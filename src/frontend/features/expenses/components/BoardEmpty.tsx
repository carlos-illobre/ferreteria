// CU-15 RF-RE-03
import type { JSX } from "preact";
import text from "@lib/theme/text.module.css";
import { Icon } from "@lib/ui/index";
import type { CostColumn } from "../boardCost";
import styles from "./CostCard.module.css";

interface BoardEmptyProps {
  column: CostColumn;
  hasRecurring: boolean;
}

// What an empty column says (docs/ux/maqueta/_fuente/pantallas/expenses.html «Tablero», empty()).
export const BoardEmpty = ({ column, hasRecurring }: BoardEmptyProps): JSX.Element => {
  if (column === "rec")
    return (
      <>
        <Icon name="circle-check" class={styles.emptyIcon} />
        <span>Los que se repiten ya están confirmados</span>
      </>
    );
  return (
    <>
      <Icon name="wallet" class={styles.emptyIcon} />
      <span>Todavía no hay costos este mes</span>
      {hasRecurring && <span class={text.quieter}>Los que se repiten esperan para confirmarlos.</span>}
    </>
  );
};

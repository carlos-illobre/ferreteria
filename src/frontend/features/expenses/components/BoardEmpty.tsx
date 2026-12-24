// CU-15 RF-RE-03
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Icon } from "@modules/ui-kit/client/ui/index";
import type { CostColumn } from "../boardCost";
import styles from "./CostCard.module.css";

interface BoardEmptyProps {
  column: CostColumn;
  hasRecurring: boolean;
  // The category filter; null: all of them.
  category: string | null;
}

// What an empty column of the board says.
// Filtered, other recurring costs may still wait: it only speaks of the category.
export const BoardEmpty = ({ column, hasRecurring, category }: BoardEmptyProps): JSX.Element => {
  if (column === "rec")
    return (
      <>
        <Icon name="circle-check" class={styles.emptyIcon} />
        <span>
          {category && hasRecurring
            ? `Nada para confirmar en ${category}`
            : "Los que se repiten ya están confirmados"}
        </span>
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

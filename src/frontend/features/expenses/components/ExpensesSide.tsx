// CU-15 RF-RE-03
import type { JSX } from "preact";
import { AddCostButton } from "./AddCostButton";
import { ByCategory } from "./ByCategory";
import { ToConfirm } from "./ToConfirm";
import styles from "./ExpensesSide.module.css";

// The side card: what to confirm (on the board, its own column), the total of each category and, at its foot, the main action.
export const ExpensesSide = ({ isBoard }: { isBoard: boolean }): JSX.Element => (
  <aside class={styles.side}>
    <div class={styles.body}>
      {!isBoard && <ToConfirm />}
      <ByCategory />
    </div>
    <div class={styles.foot}>
      <AddCostButton />
      <span class={styles.note}>También los impuestos pagados</span>
    </div>
  </aside>
);

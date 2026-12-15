// CU-15 RF-RE-03
import type { JSX } from "preact";
import { useExpenses } from "../useExpenses";
import { CostFilters } from "./CostFilters";
import { CostStats } from "./CostStats";
import { CostTable } from "./CostTable";
import { ExpensesSide } from "./ExpensesSide";
import { NoCosts } from "./NoCosts";
import styles from "./ExpensesDesktop.module.css";

// The month's costs on the left; on the right, the recurring ones to confirm, the total of each
// category and the button to note a new one (docs/ux/maqueta/desktop/expenses).
export const ExpensesDesktop = (): JSX.Element => (
  <div class={styles.ex}>
    <div class={styles.left}>
      <CostStats />
      <CostFilters />
      {useExpenses().shown.value.length ? <CostTable /> : <NoCosts />}
    </div>
    <ExpensesSide />
  </div>
);

// CU-15 RF-RE-03
import type { JSX } from "preact";
import { Columns } from "@lib/ui/index";
import { useExpenses } from "../useExpenses";
import { CostFilters } from "./CostFilters";
import { CostStats } from "./CostStats";
import { CostTable } from "./CostTable";
import { ExpensesBoard } from "./ExpensesBoard";
import { ExpensesSide } from "./ExpensesSide";
import { NoCosts } from "./NoCosts";
import styles from "./ExpensesDesktop.module.css";

const Costs = ({ isBoard }: { isBoard: boolean }): JSX.Element => {
  const hasCosts = useExpenses().shown.value.length > 0;
  if (isBoard)
    return (
      <div class={styles.pane} data-view-pane>
        <ExpensesBoard />
      </div>
    );
  return (
    <div class={styles.pane} data-view-pane>
      {hasCosts ? <CostTable /> : <NoCosts />}
    </div>
  );
};

// The month's costs on the left, as a list or a board; on the right, the recurring ones to confirm (the
// board has its own column for them), the total of each category and the button to note a new one
// (docs/ux/maqueta/desktop/expenses).
export const ExpensesDesktop = ({ isBoard }: { isBoard: boolean }): JSX.Element => (
  <Columns
    side={<ExpensesSide isBoard={isBoard} />}
    gap="s5"
    mainRows="auto auto minmax(0, 1fr)"
    class={styles.ex}
    mainClass={styles.oneColumn}
  >
    <CostStats />
    <CostFilters />
    <Costs isBoard={isBoard} />
  </Columns>
);

// CU-15 RF-RE-03
import type { JSX } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import { GroupHead, Meter } from "@lib/ui/index";
import { totalsByCategory } from "@shared/expenses/totalsByCategory";
import { useExpenses } from "../useExpenses";
import text from "./expensesText.module.css";
import styles from "./ByCategory.module.css";

// What each category adds up to this month, against the biggest one.
export const ByCategory = (): JSX.Element | null => {
  const totals = totalsByCategory(useExpenses().costs.value);
  if (!totals.length) return null;
  const max = Math.max(...totals.map(([, total]) => total));
  return (
    <div class={styles.cats}>
      <GroupHead class={styles.flush}>Por categoría</GroupHead>
      {totals.map(([category, total]) => (
        <div key={category}>
          <div class={styles.line}>
            <span>{category}</span>
            <span class={`${text.num} ${styles.amount}`}>{formatMoney(total)}</span>
          </div>
          <Meter value={Math.round((100 * total) / max)} tone="brand" label={category} />
        </div>
      ))}
    </div>
  );
};

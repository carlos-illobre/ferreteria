// CU-15 RF-RE-03
import type { JSX } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import { List, ListItem, Tile } from "@lib/ui/index";
import { dayMonth } from "../dayMonth";
import { useExpenses } from "../useExpenses";
import text from "./expensesText.module.css";
import styles from "./CostTable.module.css";

// The phone's list of the month's costs: what, its category and day, and the amount.
export const CostList = (): JSX.Element => (
  <List class={styles.items}>
    {useExpenses().shown.value.map((cost) => (
      <ListItem
        key={cost.id}
        lead={<Tile icon={cost.icon} tone="muted" />}
        end={<span class={`${text.row} ${text.num}`}>{formatMoney(cost.amount)}</span>}
      >
        <span class={text.row}>{cost.name}</span>
        <span class={text.quieter}>{`${cost.category} · ${dayMonth(cost.paidOn)}`}</span>
      </ListItem>
    ))}
  </List>
);

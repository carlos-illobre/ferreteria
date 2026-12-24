// CU-15 RF-RE-03
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { List, ListItem, Tile } from "@modules/ui-kit/client/ui/index";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { useExpenses } from "../useExpenses";

// The phone's list of the month's costs: what, its category and day, and the amount.
export const CostList = (): JSX.Element => (
  <List>
    {useExpenses().shown.value.map((cost) => (
      <ListItem
        key={cost.id}
        viewItem={cost.id}
        lead={<Tile icon={cost.icon} tone="muted" />}
        end={<span class={`${text.row} ${text.num}`}>{formatMoney(cost.amount)}</span>}
      >
        <span class={text.row}>{cost.name}</span>
        <span class={text.quieter}>{`${cost.category} · ${dayMonth(cost.paidOn)}`}</span>
      </ListItem>
    ))}
  </List>
);

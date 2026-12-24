// CU-12 RF-CO-01 RF-CO-06
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { List, ListItem, Tile } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import type { OrderRow } from "../createOrders";
import { whenText } from "../orderDates";
import { statusLook } from "../orderLook";
import { useOrders } from "../useOrders";
import { NoOrders } from "./NoOrders";

const Item = ({ row }: { row: OrderRow }): JSX.Element => {
  const orders = useOrders();
  const look = statusLook(row.order.status);
  const state = row.isLate ? "Atrasado" : look.label;
  return (
    <ListItem
      lead={<Tile icon={row.isLate ? "clock-alert" : look.icon} tone={row.isLate ? "danger" : "brand"} />}
      end={<span class={`${text.row} ${text.num}`}>{formatMoney(row.net)}</span>}
      viewItem={row.order.id}
      onClick={() => orders.open(row.order)}
    >
      <span class={text.row}>
        {row.order.supplier} <span class={text.quieter}>{row.order.id}</span>
      </span>
      <span
        class={text.quieter}
      >{`${state} · ${whenText(row.order, orders.settings.today, row.isLate)}`}</span>
    </ListItem>
  );
};

// One item per order: tapping it opens it.
export const PhoneOrderList = (): JSX.Element => {
  const shown = useOrders().shown.value;
  if (!shown.length) return <NoOrders />;
  return (
    <List>
      {shown.map((row) => (
        <Item key={row.order.id} row={row} />
      ))}
    </List>
  );
};

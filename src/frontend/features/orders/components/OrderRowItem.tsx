// CU-12 RF-CO-01 RF-CO-06
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Button, Icon, Pill, RowName, TableCell, TableRow, Tile } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import type { OrderRow } from "../createOrders";
import { madeOn, onDay, whenText } from "../orderDates";
import { statusLook } from "../orderLook";
import { useOrders } from "../useOrders";
import styles from "./OrdersTable.module.css";

export interface OrderRowItemProps {
  row: OrderRow;
}

const isClosed = ({ order }: OrderRow): boolean =>
  order.status === "received" || order.status === "cancelled";

const When = ({ row }: OrderRowItemProps): JSX.Element => {
  const { today } = useOrders().settings;
  const when = whenText(row.order, today, row.isLate);
  return (
    <>
      {row.isLate ? (
        <Pill tone="error" icon="clock-alert">
          {when}
        </Pill>
      ) : (
        <span class={text.quiet}>{when}</span>
      )}
      <div class={text.quieter}>{`Hecho ${onDay(madeOn(row.order), today)}`}</div>
    </>
  );
};

const Supplier = ({ row }: OrderRowItemProps): JSX.Element => (
  <div class={styles.who}>
    <Tile icon="truck" tone={row.isLate ? "danger" : "brand"} />
    <span class={styles.names}>
      <RowName>{row.order.supplier}</RowName>
      <span class={text.quieter}>{row.order.id}</span>
    </span>
  </div>
);

// Cancelling it does not open it.
const CancelButton = ({ row }: OrderRowItemProps): JSX.Element => {
  const orders = useOrders();
  return (
    <Button
      variant="plain"
      size="sm"
      isIcon
      label="Cancelar el pedido"
      tip="Cancelar el pedido"
      data-shortcut="orders.cancel"
      onClick={(event) => {
        event.stopPropagation();
        orders.cancel(row.order);
      }}
    >
      <Icon name="circle-x" size="s" />
    </Button>
  );
};

// One order: tapping it opens it; the cross cancels it while it is awaited.
export const OrderRowItem = ({ row }: OrderRowItemProps): JSX.Element => {
  const orders = useOrders();
  const look = statusLook(row.order.status);
  return (
    <TableRow
      {...(row.isLate ? { tone: "error" as const } : {})}
      viewItem={row.order.id}
      onClick={() => orders.open(row.order)}
    >
      <TableCell>
        <Supplier row={row} />
      </TableCell>
      <TableCell>
        <Pill tone={look.tone} icon={look.icon} class={styles.pill}>
          {look.label}
        </Pill>
      </TableCell>
      <TableCell>
        <When row={row} />
      </TableCell>
      <TableCell isRight>
        <div class={`${text.row} ${text.num}`}>{formatMoney(row.net)}</div>
        <div class={text.quieter}>{countText(row.lines, "renglón", { many: "renglones" })}</div>
      </TableCell>
      <TableCell>{!isClosed(row) && <CancelButton row={row} />}</TableCell>
    </TableRow>
  );
};

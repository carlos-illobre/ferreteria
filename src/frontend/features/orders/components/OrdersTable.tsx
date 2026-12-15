// CU-12 RF-CO-01 RF-CO-06
import type { JSX } from "preact";
import { Table } from "@lib/ui/index";
import { useOrders } from "../useOrders";
import { OrderRowItem } from "./OrderRowItem";
import styles from "./OrdersTable.module.css";

const columns = [
  { label: "Proveedor" },
  { label: "Estado" },
  { label: "Cuándo" },
  { label: "Total", isRight: true },
  { label: "" },
];

// The orders of the filter; a late one in red (docs/ux/maqueta orders.html #list).
export const OrdersTable = (): JSX.Element => (
  <Table columns={columns} class={styles.table}>
    {useOrders().shown.value.map((row) => (
      <OrderRowItem key={row.order.id} row={row} />
    ))}
  </Table>
);

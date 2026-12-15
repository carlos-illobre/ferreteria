// CU-12 RF-CO-05 RF-LP-16
import type { JSX } from "preact";
import { Table } from "@lib/ui/index";
import { lineKey } from "../lineKey";
import { useOrder } from "../useOrder";
import { EmptyOrder } from "./EmptyOrder";
import { OrderLineRow } from "./OrderLineRow";
import styles from "./OrderLinesTable.module.css";

const columns = [
  { label: "Producto" },
  { label: "Cantidad" },
  { label: "Lista", isRight: true },
  { label: "Desc.", isRight: true },
  { label: "Neto", isRight: true },
  { label: "" },
];

// The lines with their quantity, list price, discount and net (docs/ux/maqueta order.html #lines).
export const OrderLinesTable = (): JSX.Element => {
  const { lines } = useOrder().order.value;
  if (!lines.length) return <EmptyOrder />;
  return (
    <Table columns={columns} class={styles.table}>
      {lines.map((line) => (
        <OrderLineRow key={lineKey(line)} line={line} />
      ))}
    </Table>
  );
};

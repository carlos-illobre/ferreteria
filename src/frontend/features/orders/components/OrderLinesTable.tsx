// CU-12 RF-CO-05 RF-LP-16
import type { JSX } from "preact";
import { Table } from "@modules/ui-kit/client/ui/index";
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
];
// A draft's lines can be taken out.
const draftColumns = [...columns, { label: "" }];

// The lines with their quantity, list price, discount and net.
export const OrderLinesTable = (): JSX.Element => {
  const order = useOrder();
  const { lines } = order.order.value;
  if (!lines.length) return <EmptyOrder />;
  return (
    <Table columns={order.isDraft.value ? draftColumns : columns} class={styles.table}>
      {lines.map((line, index) => (
        <OrderLineRow key={lineKey(line)} line={line} isLatest={index === lines.length - 1} />
      ))}
    </Table>
  );
};

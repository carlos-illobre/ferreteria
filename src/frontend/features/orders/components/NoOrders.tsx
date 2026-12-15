// CU-12
import type { JSX } from "preact";
import { Button, Empty } from "@lib/ui/index";
import { useOrders } from "../useOrders";
import styles from "./OrdersTable.module.css";

// No orders yet: the first one starts by choosing its supplier (docs/ux/maqueta orders.html «Ninguno todavía»).
export const NoOrders = (): JSX.Element => {
  const orders = useOrders();
  return (
    <div class={styles.wrap}>
      <Empty icon="clipboard-list" title="Todavía no hay pedidos">
        <Button
          variant="soft"
          size="sm"
          onClick={(event) => (orders.pickerAnchor.value = event.currentTarget as HTMLElement)}
        >
          Armar el primero
        </Button>
      </Empty>
    </div>
  );
};

// CU-12 RF-CO-01 RF-CO-06
import type { JSX } from "preact";
import { useOrders } from "../useOrders";
import { NoOrders } from "./NoOrders";
import { OrdersStats } from "./OrdersStats";
import { OrdersTable } from "./OrdersTable";
import { OrdersTools } from "./OrdersTools";
import { ToOrderCard } from "./ToOrderCard";
import styles from "./OrdersDesktop.module.css";

// The orders on the left, with what is late or on its way on top; on the right, what to order.
export const OrdersDesktop = (): JSX.Element => (
  <div class={styles.orders} data-view-pane>
    <div class={styles.left}>
      <OrdersStats />
      <OrdersTools />
      {useOrders().shown.value.length ? <OrdersTable /> : <NoOrders />}
    </div>
    <ToOrderCard />
  </div>
);

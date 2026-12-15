// CU-12 RF-CO-01 RF-CO-06
import type { JSX } from "preact";
import { Columns } from "@lib/ui/index";
import { useOrders } from "../useOrders";
import { NoOrders } from "./NoOrders";
import { OrdersStats } from "./OrdersStats";
import { OrdersTable } from "./OrdersTable";
import { OrdersTools } from "./OrdersTools";
import { ToOrderCard } from "./ToOrderCard";
import styles from "./OrdersDesktop.module.css";

// The orders on the left, with what is late or on its way on top; on the right, what to order.
export const OrdersDesktop = (): JSX.Element => (
  <div class={styles.pane} data-view-pane>
    <Columns
      side={<ToOrderCard />}
      sideWidth="clamp(300px, 24vw, 360px)"
      gap="s5"
      mainRows="auto auto minmax(0, 1fr)"
      mainClass={styles.main}
    >
      <OrdersStats />
      <OrdersTools />
      {useOrders().shown.value.length ? <OrdersTable /> : <NoOrders />}
    </Columns>
  </div>
);

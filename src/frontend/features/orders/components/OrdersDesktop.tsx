// CU-12 RF-CO-01 RF-CO-06
import type { JSX } from "preact";
import { Columns } from "@modules/ui-kit/client/ui/index";
import { useOrders } from "../useOrders";
import { NoOrders } from "./NoOrders";
import { OrdersStats } from "./OrdersStats";
import { OrdersTable } from "./OrdersTable";
import { OrdersTools } from "./OrdersTools";
import { ToOrderCard } from "./ToOrderCard";

// The orders on the left, with what is late or on its way on top; on the right, what to order.
export const OrdersDesktop = (): JSX.Element => (
  <Columns
    side={<ToOrderCard />}
    sideWidth="clamp(300px, 24vw, 360px)"
    canStack
    gap="s5"
    mainRows="auto auto minmax(0, 1fr)"
    data-view-pane
  >
    <OrdersStats />
    <OrdersTools />
    {useOrders().shown.value.length ? <OrdersTable /> : <NoOrders />}
  </Columns>
);

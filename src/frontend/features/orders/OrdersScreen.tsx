// CU-12 RF-CO-01 RF-CO-02 RF-CO-06 RF-IN-07
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { devCase } from "@lib/dev/devCase";
import { useNavigate } from "@lib/router/useNavigate";
import { Fill, useStoredView, useViewport, ViewSwitch, type ViewChoice } from "@lib/ui/index";
import { listOrders, listSuggestions, settings } from "./api";
import { BoardLayers } from "./components/BoardLayers";
import { NewOrderPicker } from "./components/NewOrderPicker";
import { OrdersBoard } from "./components/OrdersBoard";
import { OrdersDesktop } from "./components/OrdersDesktop";
import { OrdersPhone } from "./components/OrdersPhone";
import { createOrders } from "./createOrders";
import { ordersActions } from "./ordersActions";
import { OrdersContext, type OrdersStore } from "./OrdersContext";

// ?view=board|list (development only) is the mockup's «Vista» of «Estados».
const viewAsked = (): ViewChoice | undefined => {
  const asked = devCase("view");
  return asked === "board" || asked === "list" ? asked : undefined;
};

const useOrdersStore = (): OrdersStore | null => {
  const [orders, setOrders] = useState<OrdersStore | null>(null);
  const navigate = useNavigate();
  useEffect(() => {
    void Promise.all([listOrders(), listSuggestions()]).then(([list, suggestions]) => {
      const store = createOrders(settings, list, suggestions);
      setOrders({ ...store, ...ordersActions(store, navigate) });
    });
  }, []);
  return orders;
};

// Pedidos: what is on its way or late, what to order, and open or start an order; as a list or as a
// board with a column per state (docs/ux/maqueta orders.html «Lista | Tablero»).
const Views = (): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const { view, setView } = useStoredView("orders", viewAsked());
  const isBoard = view === "board";
  return (
    <>
      {/* The phone frame has no place beside the title for a screen's own buttons yet: the row under it. */}
      <Fill name={isPhone ? "head-more" : "head-actions"}>
        <ViewSwitch value={view} onChange={setView} />
      </Fill>
      {isPhone && <OrdersPhone isBoard={isBoard} />}
      {!isPhone && (isBoard ? <OrdersBoard /> : <OrdersDesktop />)}
    </>
  );
};

export const OrdersScreen = (): JSX.Element | null => {
  const orders = useOrdersStore();
  if (!orders) return null;
  return (
    <OrdersContext.Provider value={orders}>
      <Views />
      <NewOrderPicker />
      <BoardLayers />
    </OrdersContext.Provider>
  );
};

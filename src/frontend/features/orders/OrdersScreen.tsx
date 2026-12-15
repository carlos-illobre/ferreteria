// CU-12 RF-CO-01 RF-CO-02 RF-CO-06 RF-IN-07
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import { useLoaded } from "@lib/store/useLoaded";
import { HeadActions, useStoredView, useViewport } from "@lib/ui/index";
import { listOrders, listSuggestions, settings } from "./api";
import { BoardLayers } from "./components/BoardLayers";
import { NewOrderPicker } from "./components/NewOrderPicker";
import { OrdersBoard } from "./components/OrdersBoard";
import { OrdersDesktop } from "./components/OrdersDesktop";
import { OrdersPhone } from "./components/OrdersPhone";
import { createOrders } from "./createOrders";
import { ordersActions } from "./ordersActions";
import { OrdersContext, type OrdersStore } from "./OrdersContext";

const useOrdersStore = (): OrdersStore | undefined => {
  const navigate = useNavigate();
  return useLoaded(async () => {
    const [list, suggestions] = await Promise.all([listOrders(), listSuggestions()]);
    const store = createOrders(settings, list, suggestions);
    return { ...store, ...ordersActions(store, navigate) };
  });
};

// Pedidos: what is on its way or late, what to order, and open or start an order; as a list or as a
// board with a column per state (docs/ux/maqueta orders.html «Lista | Tablero»).
const Views = (): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const view = useStoredView("orders");
  const isBoard = view.view === "board";
  return (
    <>
      <HeadActions actions={[]} view={view} />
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

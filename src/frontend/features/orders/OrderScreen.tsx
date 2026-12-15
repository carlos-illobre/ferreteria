// CU-12 RF-CO-01 RF-CO-05 RF-CO-06 RF-LP-15 RF-LP-16 RF-IN-07 RF-US-06
import type { JSX } from "preact";
import { useEffect, useLayoutEffect, useState } from "preact/hooks";
import { useRoute } from "preact-iso";
import { Empty, useScreenTitle, useViewport } from "@lib/ui/index";
import { getOrder, listOrderProducts, listSuggestions, settings } from "./api";
import { OrderDesktop } from "./components/OrderDesktop";
import { OrderHeadActions } from "./components/OrderHeadActions";
import { OrderLayers } from "./components/OrderLayers";
import { OrderPhone } from "./components/OrderPhone";
import { createOrder } from "./createOrder";
import { orderActions } from "./orderActions";
import { OrderContext, type OrderState } from "./OrderContext";
import { statusActions } from "./statusActions";
import { suggestedOnOpen } from "./suggestedOnOpen";

const load = async (id: string): Promise<OrderState | null> => {
  const order = await getOrder(id);
  if (!order) return null;
  const groups = await listSuggestions();
  const suggestions = groups.find(({ supplier }) => supplier === order.supplier)?.products ?? [];
  const store = createOrder({ order, suggestions, products: listOrderProducts(order.supplier), settings });
  return { ...store, ...orderActions(store), ...statusActions(store) };
};

// undefined while it loads; null when there is no such order.
const useOrderState = (): OrderState | null | undefined => {
  const id = useRoute().params["id"] ?? "";
  const [state, setState] = useState<OrderState | null | undefined>(undefined);
  // A layout effect: the title is in before the View Transition that brings the screen captures it.
  useLayoutEffect(() => void load(id).then(setState), [id]);
  return state;
};

// «Armar» in Pedidos: the suggested products come in once the order is in sight, with «Deshacer».
const useSuggestedOnOpen = (order: OrderState): void =>
  useEffect(() => {
    if (
      !suggestedOnOpen.take(order.order.value.id) ||
      !order.isDraft.value ||
      !order.suggestions.value.length
    )
      return;
    const timer = setTimeout(order.addAllSuggested, 350);
    return () => clearTimeout(timer);
  }, []);

const Loaded = ({ order }: { order: OrderState }): JSX.Element => {
  useScreenTitle(`Pedido a ${order.order.value.supplier}`);
  useSuggestedOnOpen(order);
  return (
    <OrderContext.Provider value={order}>
      <OrderHeadActions />
      {useViewport().isPhone.value ? <OrderPhone /> : <OrderDesktop />}
      <OrderLayers />
    </OrderContext.Provider>
  );
};

// An order to a supplier: its lines with their discounts, the expected day, and marking it as sent.
export const OrderScreen = (): JSX.Element | null => {
  const order = useOrderState();
  if (order === undefined) return null;
  if (order === null) return <Empty icon="clipboard-list" title="No encontramos ese pedido" />;
  return <Loaded order={order} />;
};

// Tests only: the stores of Pedidos and of an order loaded from the mocks, with what their tests look at (ADR-0046
// «Stores del frontend»). The saves answer at once and keep nothing, so each test starts from the same orders.
import { signal } from "@preact/signals";
import { vi } from "vitest";
import type { HttpErrorKind } from "@lib/http/HttpError";
import { mockRows } from "@domain/DeviceCatalog/mocks/mockRows";
import type { Order } from "@shared/orders/types";
import * as api from "./api";
import { createOrder } from "./createOrder";
import { createOrders } from "./createOrders";
import type { OrderStore } from "./OrderContext";
import { orderActions } from "./orderActions";
import type { OrdersStore } from "./OrdersContext";
import { ordersActions } from "./ordersActions";
import { statusActions } from "./statusActions";

export const failures: HttpErrorKind[] = ["saveFailed", "sessionExpired", "offline"];
export const navigate = vi.fn();

export const muteSaves = (): void => {
  const answer = async (order: unknown): Promise<Order> => order as Order;
  vi.mocked(api.saveDraft).mockImplementation(answer);
  vi.mocked(api.saveSent).mockImplementation(answer);
  vi.mocked(api.saveStatus).mockImplementation(answer);
  vi.mocked(api.deleteOrder).mockResolvedValue();
};

// The changes of state sent, in order: which order, from what and to what.
export const statusSent = (): string[][] =>
  vi.mocked(api.saveStatus).mock.calls.map(([{ orderId, from, to }]) => [orderId, from, to]);

export const loadedOrders = async (): Promise<OrdersStore> => {
  const { settings, orders, suggestions } = structuredClone(await api.getOrdersData());
  const store = createOrders(settings, orders, suggestions);
  return { ...store, ...ordersActions(store, navigate) };
};

export const loadedOrder = async (id = "P-0044"): Promise<OrderStore> => {
  const data = structuredClone(await api.getOrder(id)) as NonNullable<
    Awaited<ReturnType<typeof api.getOrder>>
  >;
  const store = createOrder({ ...data, products: signal(mockRows) });
  return { ...store, ...orderActions(store), ...statusActions(store) };
};

export const orderOf = (store: OrdersStore, id: string): Order =>
  store.orders.value.find((each) => each.id === id) as Order;

// The changes go to the server one after the other: what was asked is there once they are all sent.
export const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

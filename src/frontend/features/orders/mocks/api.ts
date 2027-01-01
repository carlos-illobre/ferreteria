// The mock backend (ADR-0046): api.ts calls the server instead, with these same exports. What changes while the app
// is open stays (a cancelled order is still cancelled when it is opened).
import { keptMock } from "@lib/dev/keptMock";
import { mockDelay } from "@lib/dev/mockDelay";
import { pricingSettings } from "@domain/mocks/pricingSettings";
import { suppliers } from "@domain/mocks/suppliers";
import { today } from "@domain/mocks/today";
import { replaceById } from "@shared/arrays/replaceById";
import { addDays } from "@modules/es-ar/shared/addDays";
import { type DiscountChain, singleChain } from "@shared/orders/discountChain";
import { orderTotals } from "@shared/orders/orderTotals";
import type {
  Order,
  OrderScreenData,
  SaveStatus,
  OrdersData,
  OrdersSettings,
  SupplierSuggestions,
} from "@shared/orders/types";
import { discountsOf } from "../discountsOf";
import { offers } from "./offers";
import { orders as mockOrders } from "./orders";
import { suggestions as mockSuggestions } from "./suggestions";

const settings: OrdersSettings = { today, lateDays: 2, suppliers };

const stored = keptMock(() => structuredClone(mockOrders));
const all = stored.get;
const change = (id: string, edit: (order: Order) => Order): Order => {
  stored.set(replaceById(all(), id, edit));
  return all().find((each) => each.id === id) as Order;
};

const lastDiscounts = (supplier: string): DiscountChain =>
  singleChain((pricingSettings.supplierDiscounts[supplier] ?? 0) * 100);

// RF-IN-07: a product already in an open order is no longer suggested.
const suggestions = (): SupplierSuggestions[] => {
  const open = all().filter(({ status }) => status === "draft" || status === "sent" || status === "partial");
  const taken = new Set(open.flatMap(({ lines }) => lines.map(({ productId }) => productId)));
  return mockSuggestions
    .map(({ supplier, products }) => ({
      supplier,
      products: products.filter(({ productId }) => !taken.has(productId)),
    }))
    .filter(({ products }) => products.length > 0);
};

// The sent and partly received orders.
export const getAwaitingOrderCount = async (): Promise<number> =>
  all().filter(({ status }) => status === "sent" || status === "partial").length;

export const getOrdersData = async (): Promise<OrdersData> => ({
  settings,
  orders: all(),
  suggestions: suggestions(),
});

export const getOrder = async (id: string): Promise<OrderScreenData | null> => {
  const order = all().find((each) => each.id === id);
  if (!order) return null;
  const group = suggestions().find(({ supplier }) => supplier === order.supplier);
  return {
    settings,
    order,
    lastDiscounts: lastDiscounts(order.supplier),
    suggestions: group?.products ?? [],
    offers,
  };
};

const nextId = (): string => {
  const last = Math.max(44, ...all().map(({ id }) => Number(id.slice(2))));
  return `P-${String(last + 1).padStart(4, "0")}`;
};

export const saveNewOrder: (supplier: string, key: string) => Promise<Order> = async (supplier) => {
  const draft = all().find((each) => each.supplier === supplier && each.status === "draft");
  if (draft) return draft;
  const order: Order = {
    id: nextId(),
    supplier,
    status: "draft",
    ...discountsOf(lastDiscounts(supplier)),
    lines: [],
    createdOn: today,
    sentOn: null,
    expectedOn: addDays(today, 3),
    receivedOn: null,
    cancelledOn: null,
    missing: null,
    sentTotal: null,
  };
  stored.set([...all(), order]);
  return order;
};

export const saveDraft = async (order: Order): Promise<Order> => change(order.id, () => order);

export const saveDiscounts = async (order: Order): Promise<Order> => change(order.id, () => order);

// Marking it as sent waits for the backend a moment.
export const saveSent: (orderId: string, expectedOn: string | null, key: string) => Promise<Order> = async (
  orderId,
  expectedOn,
) => {
  await mockDelay(700);
  return change(orderId, (order) => {
    const { net, lines } = orderTotals(order);
    return { ...order, status: "sent", sentOn: today, expectedOn, sentTotal: { net, lines } };
  });
};

export const saveStatus: (sent: SaveStatus, key: string) => Promise<Order> = async ({ orderId, to }) =>
  change(orderId, (order) => ({
    ...order,
    status: to,
    cancelledOn: to === "cancelled" ? today : null,
    ...(to === "draft" ? { sentOn: null, sentTotal: null } : {}),
  }));

export const deleteOrder: (orderId: string, key: string) => Promise<void> = async (orderId) =>
  stored.set(all().filter((each) => each.id !== orderId));

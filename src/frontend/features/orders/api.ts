import { devCase } from "@lib/dev/devCase";
import { keptMock } from "@lib/dev/keptMock";
import { mockDelay } from "@lib/dev/mockDelay";
import type { CameraSample } from "@domain/CameraSample/CameraSample";
import { cameraSample, productSample } from "@domain/mocks/cameraSample";
import { linkedPhoneOwner } from "@domain/mocks/linkedPhoneOwner";
import { pricingSettings } from "@domain/mocks/pricingSettings";
import { products } from "@domain/mocks/products";
import { suppliers } from "@domain/mocks/suppliers";
import { today } from "@domain/mocks/today";
import { replaceById } from "@shared/arrays/replaceById";
import { addDays } from "@shared/dates/addDays";
import type { Offer, Order, SupplierSuggestions } from "@shared/orders/types";
import type { Product } from "@shared/sell/types";
import { manyOrders } from "./mocks/manyOrders";
import { offers } from "./mocks/offers";
import { orders as mockOrders } from "./mocks/orders";
import { suggestions as mockSuggestions } from "./mocks/suggestions";

export interface OrdersSettings {
  today: string;
  // RF-CO-06: days after the expected one for an order to be late (Administración).
  lateDays: number;
  suppliers: string[];
  // RF-CO-05: the discount of the last order to each supplier, preloaded in a new one.
  lastDiscounts: Record<string, number>;
  phoneOwner: string | null;
}

export const settings: OrdersSettings = {
  today,
  lateDays: 2,
  suppliers,
  lastDiscounts: pricingSettings.supplierDiscounts,
  phoneOwner: linkedPhoneOwner,
};

// The mock backend: what changes while the app is open stays (a cancelled order is still cancelled
// when it is opened).
const stored = keptMock(() => structuredClone(mockOrders));
const all = stored.get;
// The suggested products already put in an order: they are no longer offered («supplier|name»).
const taken = new Set<string>();
const keyOf = (supplier: string, name: string): string => `${supplier}|${name}`;

// ?case=empty (development only) is the mockup's «Ninguno todavía».
// ?case=many is its «Con muchos pedidos».
export const listOrders = async (): Promise<Order[]> => {
  if (devCase() === "empty") return [];
  if (devCase() === "many" && !all().some(({ id }) => id === manyOrders[0]?.id))
    stored.set([...all(), ...manyOrders]);
  return all();
};

// ?case=cancel and ?case=empty (development only) show any order cancelled, or just started and empty,
// as the mockup's «Cancelado» and «Recién empezado» cases.
const orderOfCase = (order: Order): Order => {
  if (devCase() === "cancel") return { ...order, status: "cancelled", cancelledOn: today };
  if (devCase() === "empty") return { ...order, status: "draft", lines: [], createdOn: today };
  return order;
};

// null when there is no such order.
export const getOrder = async (id: string): Promise<Order | null> => {
  const order = all().find((each) => each.id === id);
  return order ? orderOfCase(order) : null;
};

export const saveOrder = async (order: Order): Promise<void> =>
  stored.set(replaceById(all(), order.id, () => order));

// RF-CO-01: marking it as sent is an internal record that waits for the backend a moment.
export const saveOrderSent = async (): Promise<void> => mockDelay(700);

const nextId = (): string => {
  const last = Math.max(44, ...all().map(({ id }) => Number(id.slice(2))));
  return `P-${String(last + 1).padStart(4, "0")}`;
};

// CU-12: a new draft for the supplier, with the discount of its last order.
export const saveNewOrder = async (supplier: string): Promise<Order> => {
  const order: Order = {
    id: nextId(),
    supplier,
    status: "draft",
    discount: settings.lastDiscounts[supplier] ?? 0,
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

export const deleteOrder = async (id: string): Promise<void> =>
  stored.set(all().filter((each) => each.id !== id));

export const listSuggestions = async (): Promise<SupplierSuggestions[]> =>
  mockSuggestions
    .map(({ supplier, products: each }) => ({
      supplier,
      products: each.filter(({ name }) => !taken.has(keyOf(supplier, name))),
    }))
    .filter(({ products: each }) => each.length > 0);

// Put in an order (or back, with «Deshacer»), a suggested product is no longer offered.
export const saveSuggestionTaken = (supplier: string, name: string, isTaken: boolean): void => {
  if (isTaken) taken.add(keyOf(supplier, name));
  else taken.delete(keyOf(supplier, name));
};

// RF-LP-16, CU-06: what an order to the supplier can add; the ones on offer first, no discontinued ones.
export const listOrderProducts = (supplier: string): Product[] =>
  products
    .filter((product) => product.supplier === supplier && !product.isDiscontinued)
    .sort((a, b) => Number(b.id in offers) - Number(a.id in offers));

// The simulated camera reads the adjustable wrench of the mockup (p3).
export const getScanSample = (): CameraSample =>
  cameraSample(products.find(({ id }) => id === "p3") as Product);

// What the camera shows for a product (ProductCameraLayers asks for it; the order only scans).
export const getProductSample = productSample;

// The backend stores the product's new barcode (RF-VE-10).
export const saveProduct = async (product: Product): Promise<Product> => product;

// RF-LP-16: the offer of the product's list, if it has one.
export const getOffer = (productId: string): Offer | null => offers[productId] ?? null;

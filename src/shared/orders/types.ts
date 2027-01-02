// What Pedidos and a single order exchange with the backend (CU-12). Dates are ISO days
// («2026-12-14»), amounts in pesos without VAT, percentages as 0–100; a chain of discounts, in hundredths of a percent.
import type { InferOutput } from "valibot";
import type { DiscountChain } from "./discountChain";
import type { addToDraftSchema, correctDiscountsSchema, saveDraftSchema, saveStatusSchema } from "./schemas";

// RF-CO-06: draft → sent → partly received → received; cancelled at any point while it is awaited.
export type OrderStatus = "draft" | "sent" | "partial" | "received" | "cancelled";

// RF-LP-16: an offer of the supplier's list, with its price and until when it holds (as the list says it).
export interface Offer {
  price: number;
  until: string;
}

export interface OrderLine {
  // The product of the catalog; null for one that only the supplier's list has (no photo, an icon).
  productId: string | null;
  name: string;
  code: string | null;
  photoUrl: string | null;
  // Without a product of the catalog, the drawing of its kind (an icon name: «zap», «ruler»).
  icon: string | null;
  listPrice: number;
  // The VAT terms of its price and its rate (RF-LP-05): a draft's are today's; once sent, the ones it was sent with.
  listIncludesVat: boolean;
  vatRate: number;
  offer: Offer | null;
  quantity: number;
  // RF-CO-05: discounts of its own, in their order, and the single one they are worth; null takes the order's.
  discounts: DiscountChain | null;
  discount: number | null;
  // How many arrived, once something was received.
  received: number | null;
}

export interface Order {
  // Its correlative number («P-0045»).
  id: string;
  supplier: string;
  status: OrderStatus;
  // RF-CO-05: the discounts of the whole order, in their order, preloaded with the last ones used with the supplier, and
  // the single one they are worth.
  discounts: DiscountChain;
  discount: number;
  lines: OrderLine[];
  createdOn: string;
  sentOn: string | null;
  // RF-CO-01: when the goods are expected.
  expectedOn: string | null;
  receivedOn: string | null;
  cancelledOn: string | null;
  // What is still missing of a partly received order, long and short («Falta 1 llave»).
  missing: { text: string; short: string } | null;
  // Once sent (or cancelled), the total and number of lines as they were then (a draft computes them).
  sentTotal: { net: number; lines: number } | null;
}

// RF-IN-07: a product under its minimum stock, suggested for the next order to its supplier.
export interface SuggestedProduct {
  productId: string;
  name: string;
  missing: number;
  unit: string | null;
  listPrice: number;
  listIncludesVat: boolean;
  vatRate: number;
  // Already out of stock: the first ones to show.
  isOut: boolean;
}

export interface SupplierSuggestions {
  supplier: string;
  products: SuggestedProduct[];
}

// What both screens need besides the orders.
export interface OrdersSettings {
  today: string;
  // RF-CO-06: days after the expected one for an order to be late (Administración).
  lateDays: number;
  // Every supplier, for a new order.
  suppliers: string[];
}

// GET /api/orders/awaiting: how many orders wait for their goods (sent or partly received), for the menu's badge on
// Pedidos (CU-12).
export interface AwaitingOrders {
  awaiting: number;
}

// Pedidos: every order and what to order.
export interface OrdersData {
  settings: OrdersSettings;
  orders: Order[];
  suggestions: SupplierSuggestions[];
}

// An order's own screen (P-09): its supplier's suggested products and the offers of its list (RF-LP-16), by
// product. The products themselves are the device's catalog (ADR-0029).
export interface OrderScreenData {
  settings: OrdersSettings;
  order: Order;
  // RF-CO-05: the ones of the last order sent to its supplier, which a new one starts with.
  lastDiscounts: DiscountChain;
  suggestions: SuggestedProduct[];
  offers: Record<string, Offer>;
}

export type SaveDraft = InferOutput<typeof saveDraftSchema>;
export type CorrectDiscounts = InferOutput<typeof correctDiscountsSchema>;
export type AddToDraft = InferOutput<typeof addToDraftSchema>;
export type SaveStatus = InferOutput<typeof saveStatusSchema>;

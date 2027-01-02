// What Recepción exchanges with the backend (CU-13). Amounts in pesos; dates ISO (yyyy-mm-dd).
import type { SoldBy } from "../sell/types";
import type { InferOutput } from "valibot";
import type { SupplierInvoice } from "../invoices/types";
import type { OrderStatus } from "../orders/types";
import type { AiSpend } from "../reading/types";
import type { saveReceivingSchema } from "./schemas";

// RF-CO-06: the states an order can be in when its goods arrive (and once they did).
export type OpenOrderStatus = Extract<OrderStatus, "sent" | "partial" | "received">;

// The supplier's open order the delivery note is linked to (RF-CO-07).
export interface OpenOrder {
  id: string;
  status: OpenOrderStatus;
}

// What a line takes from its product and from the open order; with a unit chosen by a person, how each one is added to the stock (RF-VE-18).
export interface LineProduct extends SoldBy {
  // null: in no list yet, a provisional product is created with what was read (RF-CO-08).
  productId: string | null;
  // How the notices name it («llave», «Suprabond») and its gender, for «Llegaron 5 llaves de 6 pedidas».
  shortName: string;
  isFeminine: boolean;
  // How many units each one brings (bought by the box, sold by the unit: RF-IN-09).
  unitsPerPack: number;
  // In the open order: its quantity (0: not ordered) and its price; null without an order.
  orderedQuantity: number | null;
  orderPrice: number | null;
  // That price before the order's discounts; absent without one.
  orderPriceBefore?: number | undefined;
}

// RF-CO-10: a product like what a line says, to pick it with a tap.
export interface LineOption extends LineProduct {
  productId: string;
  name: string;
  brand: string;
  code: string;
  isDiscontinued: boolean;
}

// A line of the delivery note as it was read, linked to the catalog and to the open order.
export interface ReceivedLine extends LineProduct {
  // The text of the line as it was read from the photo.
  readText: string;
  // The provisional product's name, made from the text read.
  provisionalName: string | null;
  quantity: number;
  // The price on the delivery note or invoice, without VAT.
  price: number;
  // RF-CO-10: its product is the most like what was read, to be checked; null: sure, or none.
  match: "likely" | null;
  // The ones like it, the one chosen included.
  options: LineOption[];
}

// What the photo of the delivery note said (CU-13 step 2).
export interface DeliveryNote {
  supplier: string;
  number: string;
  date: string;
  // When the photo was taken («09/12, 11:05»).
  takenAt: string;
  lines: ReceivedLine[];
  // The invoice read from the same photo, when it came with the goods (dueDate etc.).
  invoice: Omit<SupplierInvoice, "id" | "supplier" | "deliveryNote" | "receivedDate" | "paidDate"> | null;
}

// ADR-0034 §9: a line of the photo while the rest is read, with what was already read of the delivery note it is of.
export type SeenNoteLine = Pick<DeliveryNote, "supplier" | "number" | "date" | "takenAt"> & {
  line: ReceivedLine;
};

// GET /api/receive/receive: what Recepción shows besides the products, which come from the device's catalog
// (ADR-0029).
export interface ReceiveData {
  suppliers: string[];
  // The open order of each supplier that has one (RF-CO-07).
  openOrders: Record<string, OpenOrder>;
  // The day the goods are received (the invoice that came with them is received that day).
  today: string;
  // RF-GE-08: how much of the month's AI cap is used.
  spend: AiSpend;
}

// POST /api/receive/read: what the photo said, linked (ADR-0034 §4), and the reading to confirm or discard.
export type ReadDeliveryNote = DeliveryNote & { readingId: string | null };

export type SaveReceiving = InferOutput<typeof saveReceivingSchema>;

// POST /api/receive/save: the receiving and what its order became (null without one).
export interface ReceivingSaved {
  receivingId: string;
  orderStatus: OpenOrderStatus | null;
}

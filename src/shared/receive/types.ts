// What Recepción exchanges with the backend (CU-13). Amounts in pesos; dates ISO (yyyy-mm-dd).

// RF-CO-06: the states an order can be in when its goods arrive.
export type OrderState = "sent" | "partiallyReceived" | "received";

// The supplier's open order the delivery note is linked to (RF-CO-07).
export interface OpenOrder {
  id: string;
  state: OrderState;
}

// A line of the delivery note as it was read, linked to the catalog and to the open order.
export interface ReceivedLine {
  // null: in no list yet, a provisional product is created with what was read (RF-CO-08).
  productId: string | null;
  // The text of the line as it was read from the photo.
  readText: string;
  // The provisional product's name, made from the text read.
  provisionalName: string | null;
  // How the notices name it («llave», «Suprabond») and its gender, for «Llegaron 5 llaves de 6 pedidas».
  shortName: string;
  isFeminine: boolean;
  quantity: number;
  // How many units each one brings (bought by the box, sold by the unit: RF-IN-09).
  unitsPerPack: number;
  // The price on the delivery note or invoice, without VAT.
  price: number;
  // In the open order: its quantity (0: not ordered) and its price; null without an order.
  orderedQuantity: number | null;
  orderPrice: number | null;
}

// RF-CO-04: a supplier invoice to be paid. Recepción hands it to Facturas when it came with the goods.
export interface SupplierInvoice {
  id: string;
  supplier: string;
  // As printed: type and number («A 0004-00018560»).
  number: string;
  total: number;
  dueDate: string;
  // null while it is unpaid.
  paidDate: string | null;
  // The delivery note it came with and the day it was received; null when photographed in Facturas.
  deliveryNote: string | null;
  receivedDate: string | null;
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

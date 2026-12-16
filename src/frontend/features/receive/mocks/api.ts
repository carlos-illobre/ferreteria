// The mock backend (ADR-0046): api.ts re-exports it until its slice connects it, with these same exports.
import { mockDelay } from "@lib/dev/mockDelay";
import { productSample } from "@domain/mocks/cameraSample";
import { linkedPhoneOwner } from "@domain/mocks/linkedPhoneOwner";
import { products } from "@domain/mocks/products";
import { receivedInvoices } from "@domain/mocks/receivedInvoices";
import { suppliers } from "@domain/mocks/suppliers";
import { today } from "@domain/mocks/today";
import type { SupplierInvoice } from "@shared/invoices/types";
import type { DeliveryNote, OpenOrder } from "@shared/receive/types";
import type { Product } from "@shared/sell/types";
import { deliveryPhoto, type DeliveryPhoto } from "./deliveryPhoto";
import { erpaDeliveryNote } from "./erpaDeliveryNote";

export interface ReceiveData {
  products: Product[];
  suppliers: string[];
  // The open order of each supplier that has one (RF-CO-07).
  openOrders: Record<string, OpenOrder>;
  // Who the phone linked to this computer belongs to (RF-US-06); null without one.
  phoneOwner: string | null;
  // The day the goods are received (the invoice that came with them is received that day).
  today: string;
  // The photo taken (simulated).
  photo: DeliveryPhoto;
}

export const getReceiveData = async (): Promise<ReceiveData> => ({
  products,
  suppliers,
  openOrders: { ERPA: { id: "P-0042", status: "sent" } },
  phoneOwner: linkedPhoneOwner,
  today,
  photo: deliveryPhoto,
});

// The linked phone takes the photo («Sacar la foto»): it shows up a moment later.
export const takeDeliveryPhoto = async (): Promise<void> => mockDelay(700);

// Reading the photo takes a moment (ADR-0034); the mock always reads ERPA's delivery note.
export const readDeliveryNote = async (): Promise<DeliveryNote> => mockDelay(2600, erpaDeliveryNote);

// The backend adds the stock, moves the order on and records the anomalies (CU-13 step 4).
export const saveReceiving = async (): Promise<void> => mockDelay(900);

// The invoice that came with the goods goes to Facturas, to be paid (RF-CO-04); «Deshacer» takes it back.
export const handInvoice = (invoice: SupplierInvoice): (() => void) => {
  receivedInvoices.value = [invoice, ...receivedInvoices.value];
  return () => (receivedInvoices.value = receivedInvoices.value.filter(({ id }) => id !== invoice.id));
};

// A photo of the product reads the product itself.
export const getProductSample = productSample;

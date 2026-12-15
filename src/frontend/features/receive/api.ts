import { devCase } from "@lib/dev/devCase";
import type { CameraSample } from "@domain/CameraSample/CameraSample";
import { cameraSample } from "@domain/mocks/cameraSample";
import { linkedPhoneOwner } from "@domain/mocks/linkedPhoneOwner";
import { products } from "@domain/mocks/products";
import { receivedInvoices } from "@domain/mocks/receivedInvoices";
import { suppliers } from "@domain/mocks/suppliers";
import { unknownBarcode } from "@domain/mocks/unknownBarcode";
import type { SupplierInvoice } from "@shared/invoices/types";
import type { DeliveryNote, OpenOrder } from "@shared/receive/types";
import type { Product } from "@shared/sell/types";
import { deliveryPhoto, type DeliveryPhoto } from "./mocks/deliveryPhoto";
import { erpaDeliveryNote } from "./mocks/erpaDeliveryNote";

// The steps of the mockup's «Estados» panel; «noorder» is «verify» for a supplier without an open order.
export type ReceiveCase = "photo" | "reading" | "verify" | "noorder" | "done";

export interface ReceiveData {
  products: Product[];
  suppliers: string[];
  // The open order of each supplier that has one (RF-CO-07).
  openOrders: Record<string, OpenOrder>;
  // Who the phone linked to this computer belongs to (RF-US-06); null without one.
  phoneOwner: string | null;
  firstCase: ReceiveCase;
  // The photo taken (simulated) and, in the cases past the reading, what was read from it.
  photo: DeliveryPhoto;
  note: DeliveryNote | null;
}

const CASES: ReceiveCase[] = ["photo", "reading", "verify", "noorder", "done"];

// ?step= (or ?case=, development only) opens the screen on a case of the mockup; otherwise, the photo.
const firstCase = (): ReceiveCase => {
  const asked = devCase("step") ?? devCase();
  return CASES.find((each) => each === asked) ?? "photo";
};

export const getReceiveData = async (): Promise<ReceiveData> => {
  const first = firstCase();
  return {
    products,
    suppliers,
    openOrders: first === "noorder" ? {} : { ERPA: { id: "P-0042", state: "sent" } },
    phoneOwner: linkedPhoneOwner,
    firstCase: first,
    photo: deliveryPhoto,
    note: first === "photo" || first === "reading" ? null : erpaDeliveryNote,
  };
};

const READING_MS = 2600;

// Reading the photo takes a moment (ADR-0004); the mock always reads ERPA's delivery note.
export const readDeliveryNote = async (): Promise<DeliveryNote> =>
  new Promise((resolve) => setTimeout(() => resolve(erpaDeliveryNote), READING_MS));

// The backend adds the stock, moves the order on and records the anomalies (CU-13 step 4).
export const saveReceiving = async (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 900));

// The invoice that came with the goods goes to Facturas, to be paid (RF-CO-04); «Deshacer» takes it back.
export const handInvoice = (invoice: SupplierInvoice): (() => void) => {
  receivedInvoices.value = [invoice, ...receivedInvoices.value];
  return () => (receivedInvoices.value = receivedInvoices.value.filter(({ id }) => id !== invoice.id));
};

export const getProductSample = (product: Product): CameraSample => cameraSample(product, unknownBarcode);

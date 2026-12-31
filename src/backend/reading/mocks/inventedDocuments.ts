// Invented documents the invented reader answers (ADR-0034 §2, ADR-0046): one of each kind, valid against its
// schema, with made-up suppliers, numbers and amounts.
import type { DeliveryNoteReading } from "@shared/receive/deliveryNoteReadingSchema";
import type { InvoiceReading } from "@shared/invoices/invoiceReadingSchema";
import type { NotebookReading } from "@shared/sales/notebookReadingSchema";
import type { ReceiptReading } from "@shared/expenses/receiptReadingSchema";

const deliveryNote: DeliveryNoteReading = {
  supplier: "Proveedor de prueba",
  number: "R 0001-00001234",
  date: "2026-12-16",
  lines: [
    { code: "1001", text: "Tornillo autoperforante 8x1 (x100)", quantity: 2, price: 4500 },
    { code: "1002", text: "Cinta aisladora 20 m negra", quantity: 10, price: 1200 },
    { code: null, text: "Llave térmica 2x16 A", quantity: 1, price: null },
  ],
  invoice: { number: "A 0001-00005678", total: 33015, dueDate: "2027-01-15" },
};

const invoice: InvoiceReading = {
  supplier: "Proveedor sin cargar",
  number: "A 0001-00005679",
  total: 125000,
  dueDate: "2027-01-15",
};

const notebook: NotebookReading = {
  day: "2026-12-15",
  lines: [
    {
      written: "Disco corte Norton 115 ... 2 x 3500 efect.",
      product: "Disco de corte Norton 115",
      quantity: 2,
      price: 3500,
      paymentMethod: "cash",
      customer: null,
    },
    {
      written: "Contacto ... 1 x 5000 efect.",
      product: "Contacto",
      quantity: 1,
      price: 5000,
      paymentMethod: "cash",
      customer: null,
    },
    {
      written: "Lija 120 ... 4 x 1?00 efect.",
      product: "Lija 120",
      quantity: 4,
      price: null,
      paymentMethod: "cash",
      customer: null,
    },
  ],
};

const receipt: ReceiptReading = {
  name: "Gas · factura de noviembre",
  category: "Servicios",
  amount: 24600,
  paidOn: "2026-12-10",
};

export const inventedDocuments = { deliveryNote, invoice, notebook, receipt };

import type { SupplierInvoice } from "@shared/invoices/types";

const invoice = (
  [supplier, number, total]: [string, string, number],
  dates: { due: string; paid?: string },
): SupplierInvoice => ({
  id: `${supplier}-${number}`,
  supplier,
  number,
  total,
  dueDate: dates.due,
  paidDate: dates.paid ?? null,
  deliveryNote: null,
  receivedDate: null,
});

// docs/ux/maqueta/_fuente/pantallas/invoices.html INV (today is 2026-12-11), in its order.
export const supplierInvoices: SupplierInvoice[] = [
  invoice(["ERPA", "A 0004-00018342", 1284500], { due: "2026-12-09" }),
  invoice(["IXNOVA", "A 0012-00093117", 642300], { due: "2026-12-12" }),
  invoice(["3GE", "A 0002-00045501", 918750], { due: "2026-12-19" }),
  invoice(["ERPA", "A 0004-00018560", 356200], { due: "2026-12-26" }),
  invoice(["3GE", "A 0002-00044987", 774000], { due: "2026-12-05", paid: "2026-12-05" }),
  invoice(["IXNOVA", "A 0012-00092870", 512600], { due: "2026-12-02", paid: "2026-12-02" }),
];

// The «Con muchas facturas» case adds these (the mockup's board CASE === "many").
export const moreSupplierInvoices: SupplierInvoice[] = [
  invoice(["Herrajes Pampa", "A 0003-00052800", 143500], { due: "2026-12-17" }),
  invoice(["Pinturas Centro", "A 0003-00052823", 230750], { due: "2026-12-18" }),
  invoice(["Eléctrica Norte", "B 0001-00031234", 220600], { due: "2026-12-03", paid: "2026-12-03" }),
  invoice(["Grifería Río", "A 0003-00052869", 405250], { due: "2026-12-20" }),
  invoice(["Tornillería Patagonia", "A 0003-00052892", 492500], { due: "2026-12-05" }),
  invoice(["Ferromax", "B 0001-00031285", 404500], { due: "2026-12-06", paid: "2026-12-06" }),
  invoice(["Sanitarios Centro", "A 0003-00052938", 667000], { due: "2026-12-23" }),
  invoice(["Plásticos Andinos", "A 0003-00052961", 754250], { due: "2026-12-24" }),
];

// What the photo of a new invoice says (the mockup's invArt: IXNOVA, due 02/01/2027).
export const photographedInvoice = {
  supplier: "IXNOVA",
  number: "A 0012-00093402",
  total: 487320,
  dueDate: "2027-01-02",
};

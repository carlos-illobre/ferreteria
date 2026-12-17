// CU-15 RF-CO-04 RF-GE-05 RNF-08: what is done in Facturas shows at once and is sent 5 s later, unless «Deshacer»
// (sendWithUndo); a send that fails stays in a notice with «Reintentar».
import { sendWithUndo } from "@lib/ui/Toast/sendWithUndo";
import { receivedInvoices } from "@domain/mocks/receivedInvoices";
import { replaceById } from "@shared/arrays/replaceById";
import type { AddInvoice, SupplierInvoice } from "@shared/invoices/types";
import { addInvoice, markInvoicePaid } from "./api";
import type { Invoices } from "./createInvoices";

export interface InvoicesActions {
  // RF-CO-04: it only records that it was paid outside the app; «Deshacer» takes it back.
  markPaid: (id: string) => void;
  // The photographed (or typed) invoice, to be paid (paidDate null) or already paid on that day.
  add: (invoice: AddInvoice) => void;
}

const setPaid = (invoices: Invoices, id: string, paidDate: string | null): void => {
  if (receivedInvoices.value.some((each) => each.id === id))
    receivedInvoices.value = replaceById(receivedInvoices.value, id, { paidDate });
  else invoices.own.value = replaceById(invoices.own.value, id, { paidDate });
};

const addedText = ({ supplier, paidDate }: AddInvoice): string =>
  paidDate
    ? `Se guardó la factura pagada de ${supplier}`
    : `Se guardó la factura de ${supplier}: queda para pagar`;

let nextId = 1;

export const invoicesActions = (invoices: Invoices): InvoicesActions => {
  // An invoice added here has the server's id once it is saved; marking it paid waits for that.
  const savedIds = new Map<string, Promise<string>>();
  const serverIdOf = (id: string): Promise<string> => savedIds.get(id) ?? Promise.resolve(id);
  return {
    markPaid: (id) => {
      const invoice = invoices.all.value.find((each) => each.id === id);
      if (!invoice) return;
      setPaid(invoices, id, invoices.data.today);
      sendWithUndo({
        toast: { text: `Factura de ${invoice.supplier} marcada pagada`, isOk: true },
        send: async (key) => markInvoicePaid(await serverIdOf(id), key),
        undo: () => setPaid(invoices, id, null),
        failedText: `No se pudo marcar pagada la factura de ${invoice.supplier}`,
        savedText: `Se marcó pagada la factura de ${invoice.supplier}`,
      });
    },
    add: (invoice) => {
      const { supplier, number, total, dueDate, paidDate } = invoice;
      const shown = { supplier, number, total, dueDate, paidDate, deliveryNote: null, receivedDate: null };
      const row: SupplierInvoice = { ...shown, id: `new-${nextId++}` };
      invoices.own.value = [row, ...invoices.own.value];
      invoices.filter.value = invoice.paidDate ? "paid" : "open";
      sendWithUndo({
        toast: { text: addedText(invoice), isOk: true },
        send: (key) => {
          const saved = addInvoice(invoice, key).then(({ id }) => id);
          savedIds.set(row.id, saved);
          return saved;
        },
        undo: () => (invoices.own.value = invoices.own.value.filter(({ id }) => id !== row.id)),
        failedText: `No se pudo guardar la factura de ${invoice.supplier}`,
        savedText: `Se guardó la factura de ${invoice.supplier}`,
      });
    },
  };
};

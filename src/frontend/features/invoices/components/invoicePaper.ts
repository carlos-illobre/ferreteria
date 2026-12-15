import { formatMoney } from "@lib/format/formatMoney";
import type { ReadInvoice } from "../api";
import styles from "./InvoiceCamera.module.css";

const dayMonthYear = (iso: string): string => iso.split("-").reverse().join("/");

// What the camera sees until the real one: the paper invoice (docs/ux/maqueta invoices.html invArt).
export const invoicePaper = (invoice: ReadInvoice): string =>
  `<div class="${styles.paper}"><div class="${styles.head}"><b>${invoice.supplier} S.A.</b><span>FACTURA ${invoice.number.slice(0, 1)}</span></div>` +
  `<div class="${styles.meta}"><span>N.º ${invoice.number.slice(2)}</span><span>Vto. ${dayMonthYear(invoice.dueDate)}</span></div>` +
  `<i></i><i style="width:70%"></i><i style="width:84%"></i><i style="width:60%"></i>` +
  `<div class="${styles.total}"><span>TOTAL</span><b>${formatMoney(invoice.total)}</b></div></div>`;

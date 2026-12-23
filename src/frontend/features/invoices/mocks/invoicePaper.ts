// CU-15
// What the simulated camera sees (mocks mode): the paper invoice.
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import styles from "../components/InvoiceCamera.module.css";
import type { photographedInvoice } from "./supplierInvoices";

export const invoicePaper = (invoice: typeof photographedInvoice): string =>
  `<div class="${styles.paper}"><div class="${styles.head}"><b>${invoice.supplier} S.A.</b><span>FACTURA ${invoice.number.slice(0, 1)}</span></div>` +
  `<div class="${styles.meta}"><span>N.º ${invoice.number.slice(2)}</span><span>Vto. ${dayMonthYear(invoice.dueDate)}</span></div>` +
  `<i></i><i></i><i></i><i></i>` +
  `<div class="${styles.total}"><span>TOTAL</span><b>${formatMoney(invoice.total)}</b></div></div>`;

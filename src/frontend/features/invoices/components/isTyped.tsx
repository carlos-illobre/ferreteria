// CU-15 RF-GE-10: whether the invoice is typed by hand: nothing was read, or, with no AI chosen, it is typed looking at the photo.
import { isUnread } from "@domain/ReceiptUpload/aiSpend";
import type { InvoiceForm } from "../createInvoiceForm";

export const isTyped = ({ reading }: InvoiceForm): boolean => !reading.document.value || isUnread();

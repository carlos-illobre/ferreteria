// CU-15 RF-GE-10: over the invoice's photo while it is read; with no AI chosen it only goes to the server, to type from it.
import { isUnread, SAVING_PHOTO } from "@domain/ReceiptUpload/aiSpend";

export const takenHint = (): string => (isUnread() ? SAVING_PHOTO : "Leyendo la factura…");

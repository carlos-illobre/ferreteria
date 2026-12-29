// RF-RS-25 RF-RS-44: the state of a receipt as people see it: an issued one waits for its signature or has it.
import type { ReceiptRow } from "@modules/payslip/shared/receiptViews";

export type ReceiptState = ReceiptRow["status"] | "signed";

export const receiptState = ({ status, signedOn }: Pick<ReceiptRow, "status" | "signedOn">): ReceiptState =>
  status === "issued" && signedOn !== null ? "signed" : status;

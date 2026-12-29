// RF-RS-25 RF-RS-44: how each state of a receipt reads and looks.
import type { ReceiptRow } from "@modules/payslip/shared/receiptViews";
import type { IconName } from "@modules/ui-kit/client/ui/Icon/Icon";
import type { PillProps } from "@modules/ui-kit/client/ui/Pill/Pill";
import { receiptState, type ReceiptState } from "./receiptState";

export interface ReceiptLook {
  text: string;
  tone: NonNullable<PillProps["tone"]>;
  icon: IconName;
}

const looks = {
  draft: { text: "Borrador", tone: "neutral", icon: "pencil" },
  review: { text: "Para revisar", tone: "urgent", icon: "clock" },
  approved: { text: "Aprobado", tone: "brand", icon: "badge-check" },
  issued: { text: "Falta la firma", tone: "urgent", icon: "pen-line" },
  signed: { text: "Firmado", tone: "success", icon: "circle-check" },
  voided: { text: "Anulado", tone: "error", icon: "ban" },
} satisfies Record<ReceiptState, ReceiptLook>;

export const receiptLook = (receipt: Pick<ReceiptRow, "status" | "signedOn">): ReceiptLook =>
  looks[receiptState(receipt)];

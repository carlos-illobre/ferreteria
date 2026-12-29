// RF-RS-25 RF-RS-44: the state of a receipt.
import type { JSX } from "preact";
import type { ReceiptRow } from "@modules/payslip/shared/receiptViews";
import { Pill } from "@modules/ui-kit/client/ui/index";
import { receiptLook } from "../receiptLooks";

export const ReceiptPill = ({
  receipt,
}: {
  receipt: Pick<ReceiptRow, "status" | "signedOn">;
}): JSX.Element => {
  const { text, tone, icon } = receiptLook(receipt);
  return (
    <Pill size="sm" tone={tone} icon={icon}>
      {text}
    </Pill>
  );
};

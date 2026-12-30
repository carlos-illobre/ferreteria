// CU-09
// The phone's «Cobrar»: how the total comes out, invoice, customer and every payment method in sight.
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { Overlay, Stack } from "@modules/ui-kit/client/ui/index";
import { useSell } from "../useSell";
import { ChargeButton } from "./ChargeButton";
import { CustomerBox } from "./CustomerBox";
import { InvoicePicker } from "./InvoicePicker";
import { NewPricesNotice } from "./NewPricesNotice";
import { PaymentList } from "./PaymentList";
import { TotalWhy } from "./TotalWhy";

export interface ChargeSheetProps {
  onClose: () => void;
}

export const ChargeSheet = ({ onClose }: ChargeSheetProps): JSX.Element => {
  const sell = useSell();
  const charge = async (): Promise<void> => {
    await sell.askOrCharge();
    // RF-PR-13: with new prices it was not charged; the sheet stays open to check them. So it does while it asks (RF-VE-15).
    if (!sell.isAsking.value && sell.oldTotal.value === null) onClose();
  };
  const isEmpty = !sell.lines.value.length;
  useEffect(() => {
    if (isEmpty) onClose();
  }, [isEmpty]);
  return (
    <Overlay
      title="Cobrar"
      icon="wallet"
      foot={<ChargeButton onCharge={() => void charge()} />}
      onClose={onClose}
    >
      <Stack>
        <NewPricesNotice />
        <TotalWhy hasTotal />
        <InvoicePicker />
        <CustomerBox />
        <PaymentList />
      </Stack>
    </Overlay>
  );
};

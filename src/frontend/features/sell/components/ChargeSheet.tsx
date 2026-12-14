import type { JSX } from "preact";
import { Overlay } from "@lib/ui/index";
import { useSell } from "../useSell";
import { ChargeButton } from "./ChargeButton";
import { CustomerBox } from "./CustomerBox";
import { InvoicePicker } from "./InvoicePicker";
import { PaymentList } from "./PaymentList";
import { TotalWhy } from "./TotalWhy";
import dialog from "./SellDialog.module.css";

export interface ChargeSheetProps {
  onClose: () => void;
}

// The phone's «Cobrar»: how the total comes out, invoice, customer and every payment method in sight.
export const ChargeSheet = ({ onClose }: ChargeSheetProps): JSX.Element => {
  const sell = useSell();
  const charge = async (): Promise<void> => {
    await sell.charge();
    onClose();
  };
  return (
    <Overlay
      title="Cobrar"
      icon="wallet"
      foot={<ChargeButton isPrivate onCharge={() => void charge()} />}
      onClose={onClose}
    >
      <div class={dialog.stack}>
        <TotalWhy hasTotal />
        <InvoicePicker />
        <CustomerBox />
        <PaymentList />
      </div>
    </Overlay>
  );
};

// CU-09 step 5: charge the sale; not while it is empty or a line has no price (RF-PR-03).
import type { JSX } from "preact";
import { isCutHere } from "@domain/Offline/isCutHere";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Button, useAfterDelay, useFlash } from "@modules/ui-kit/client/ui/index";
import { useSell } from "../useSell";
import { chargeLabel } from "./chargeLabel";
import styles from "./ChargeButton.module.css";

export interface ChargeButtonProps {
  // The phone bar says only «Cobrar»; the total is already next to it.
  isShort?: boolean;
  onCharge?: () => void;
}

export const ChargeButton = ({ isShort, onCharge }: ChargeButtonProps): JSX.Element => {
  const sell = useSell();
  const pending = sell.pendingCount.value;
  const isBusy = useAfterDelay(sell.isCharging.value);
  const full = `Cobrar ${formatMoney(sell.total.value)} · ${sell.payment.value.name}`;
  // RF-SC-01: chosen before the cut.
  const isAccountInCut = sell.paymentId.value === "account" && isCutHere();
  const label = chargeLabel({ pending, isAccountInCut, isShort, full });
  const flash = useFlash<HTMLSpanElement>(label);
  return (
    <Button
      variant="primary"
      size="lg"
      isBlock={!isShort}
      isBusy={isBusy}
      data-shortcut="sell.charge"
      isDisabled={!sell.lines.value.length || pending > 0 || isAccountInCut}
      onClick={onCharge ?? (() => void sell.charge())}
    >
      <span ref={flash} class={styles.text} data-keep="">
        {label}
      </span>
    </Button>
  );
};

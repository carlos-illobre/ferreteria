import type { JSX } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import { Button, useFlash } from "@lib/ui/index";
import { useSell } from "../useSell";
import { pendingText } from "./pendingText";
import { useAfterDelay } from "./useAfterDelay";
import styles from "./ChargeButton.module.css";

export interface ChargeButtonProps {
  // The phone bar says only «Cobrar»; the total is already next to it.
  isShort?: boolean;
  onCharge?: () => void;
}

const labelOf = (pending: number, text: string): string => (pending ? pendingText(pending) : text);

// CU-09 step 5: charge the sale; not while it is empty or a line has no price (RF-PR-03).
export const ChargeButton = ({ isShort, onCharge }: ChargeButtonProps): JSX.Element => {
  const sell = useSell();
  const pending = sell.pendingCount.value;
  const isBusy = useAfterDelay(sell.isCharging.value);
  const full = `Cobrar ${formatMoney(sell.total.value)} · ${sell.payment.value.name}`;
  const label = labelOf(pending, isShort ? "Cobrar" : full);
  const flash = useFlash<HTMLSpanElement>(label);
  return (
    <Button
      variant="primary"
      size="lg"
      isBlock={!isShort}
      isBusy={isBusy}
      isDisabled={!sell.lines.value.length || pending > 0}
      onClick={onCharge ?? (() => void sell.charge())}
    >
      <span ref={flash} class={styles.text} data-keep="">
        {label}
      </span>
    </Button>
  );
};

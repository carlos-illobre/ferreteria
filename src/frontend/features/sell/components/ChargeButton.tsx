// CU-09 step 5: charge the sale; not while it is empty or a line has no price (RF-PR-03).
import type { JSX } from "preact";
import { isCutHere } from "@domain/Offline/isCutHere";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Button, useAfterDelay, useFlash } from "@modules/ui-kit/client/ui/index";
import type { SellStore } from "../SellContext";
import { useSell } from "../useSell";
import { chargeLabel } from "./chargeLabel";
import { chargeStop } from "./chargeStop";
import { toFinder } from "./toFinder";
import styles from "./ChargeButton.module.css";

export interface ChargeButtonProps {
  // The phone bar says only «Cobrar»; the total is already next to it.
  isShort?: boolean;
  onCharge?: () => void;
}

// RF-TE-42: what is missing, asked for: the profit of the first product without a price, or another way to pay.
const askMissing = (sell: SellStore): void => {
  if (sell.pendingCount.value > 0) sell.priceAsks.value += 1;
  else document.querySelector<HTMLElement>('[data-shortcut="sell.payment"]')?.click();
};

// Pressed by its shortcut or by the mark, the cursor may still be in a quantity just written: it counts before.
const leaveQuantity = (): void => document.querySelector<HTMLElement>("[data-steps] input:focus")?.blur();

// RF-TE-43: charged, the cursor is in the search box for the next customer.
const chargeHere = async (sell: SellStore): Promise<void> => {
  await sell.askOrCharge();
  if (!sell.lines.value.length) toFinder();
};

interface Charge {
  label: string;
  isAsking: boolean;
  // Why it can do nothing yet (RF-GE-14); null, it can.
  offWhy: string | null;
}
const useCharge = ({ isShort, onCharge }: ChargeButtonProps): Charge => {
  const sell = useSell();
  const pending = sell.pendingCount.value;
  const full = `Cobrar ${formatMoney(sell.total.value)} · ${sell.payment.value.name}`;
  // RF-SC-01: chosen before the cut.
  const isAccountInCut = sell.paymentId.value === "account" && isCutHere();
  const isEmpty = sell.lines.value.length === 0;
  const facts = { pending, isAccountInCut, full };
  const stop = chargeStop({ ...facts, isEmpty });
  // On the computer it is not off with something missing: it takes there.
  const isAsking = stop !== null && !isEmpty && !onCharge;
  return { label: chargeLabel({ ...facts, isShort }), isAsking, offWhy: isAsking ? null : stop };
};

export const ChargeButton = (props: ChargeButtonProps): JSX.Element => {
  const sell = useSell();
  const isBusy = useAfterDelay(sell.isCharging.value);
  const { label, isAsking, offWhy } = useCharge(props);
  const flash = useFlash<HTMLSpanElement>(label);
  const press = (): void => (leaveQuantity(), isAsking ? askMissing(sell) : void chargeHere(sell));
  return (
    <Button
      variant="primary"
      size="lg"
      isBlock={!props.isShort}
      isBusy={isBusy}
      data-shortcut="sell.charge"
      class={isAsking ? styles.isAsking : undefined}
      offWhy={offWhy}
      onClick={props.onCharge ?? press}
    >
      {/* Drawn anew when it goes on or off: a flash started in that same step may leave it, in some browsers, in the grey it had. */}
      <span key={String(isAsking || offWhy !== null)} ref={flash} class={styles.text} data-keep="">
        {/* In two lines, never one that starts with the dot, nor the sign apart from its amount. */}
        {label.replace(" ·", "\u00a0·").replace("$ ", "$\u00a0")}
      </span>
    </Button>
  );
};

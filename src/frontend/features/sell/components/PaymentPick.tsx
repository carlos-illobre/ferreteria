// CU-09
// The chosen payment method; the others drop down in a list, leaving room for the formula.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Icon, Popover } from "@modules/ui-kit/client/ui/index";
import { useSell } from "../useSell";
import { PaymentList } from "./PaymentList";
import { PaymentName } from "./PaymentName";
import styles from "./Payment.module.css";

export const PaymentPick = (): JSX.Element => {
  const sell = useSell();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const close = (): void => setAnchor(null);
  return (
    <>
      <button
        type="button"
        class={styles.pick}
        aria-haspopup="listbox"
        data-shortcut="sell.payment"
        aria-expanded={anchor !== null}
        onClick={(event) => setAnchor(anchor ? null : event.currentTarget)}
      >
        <PaymentName method={sell.payment.value} />
        <Icon name="chevron-down" size="s" class={styles.chevron} />
      </button>
      {anchor && (
        <Popover anchor={anchor} width={anchor.offsetWidth} onClose={close}>
          <div class={styles.pop}>
            <PaymentList onChoose={close} />
          </div>
        </Popover>
      )}
    </>
  );
};

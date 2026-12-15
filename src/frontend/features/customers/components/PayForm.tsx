// CU-14 RF-CC-03 RF-CC-05
import type { JSX } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import { formatThousands } from "@lib/format/formatThousands";
import { GroupHead, Help, Icon, Input, useFlash } from "@lib/ui/index";
import { paymentLook } from "@domain/PaymentPill/paymentLook";
import type { AccountPaymentMethod } from "@shared/customers/types";
import { methodNames } from "../accountText";
import { useAccount } from "../useAccount";
import { ImputeList } from "./ImputeList";
import styles from "./PayForm.module.css";

const methods: AccountPaymentMethod[] = ["cash", "mp", "transfer"];

const PartialHelp = (): JSX.Element => (
  <Help title="Todo o una parte">
    <p>
      Paga lo que quiera: <b>todo o una parte</b>. Escribí el monto.
    </p>
    <p>
      Lo que pague se descuenta de las compras <b>más viejas primero</b>: esas quedan pagadas a su precio de
      hoy y ya no cambian.
    </p>
  </Help>
);

// The customer pays what they want: the whole debt comes typed, selected when touched (docs/ux/maqueta
// customer.html wirePay); never more than the debt.
const Amount = (): JSX.Element => {
  const store = useAccount();
  const typed = (value: string): void => {
    const digits = value.replace(/\D/g, "");
    store.amount.value = digits ? Math.min(store.debt.value, Number(digits)) : null;
  };
  const amount = store.amount.value;
  return (
    <div class={styles.field} onFocusIn={(event) => (event.target as HTMLInputElement).select?.()}>
      <span class={styles.label}>
        Cuánto paga
        <PartialHelp />
      </span>
      <div class={styles.amount}>
        <Input
          value={amount === null ? "" : formatThousands(amount)}
          label="Cuánto paga"
          affix="$"
          isNumeric
          inputMode="numeric"
          onInput={typed}
          onEnter={() => void store.pay()}
        />
      </div>
    </div>
  );
};

const Methods = (): JSX.Element => {
  const store = useAccount();
  return (
    <div class={styles.methods}>
      <GroupHead class={styles.head}>Cómo paga</GroupHead>
      <div class={styles.options} role="radiogroup" aria-label="Cómo paga">
        {methods.map((method) => (
          <button
            key={method}
            type="button"
            role="radio"
            aria-checked={store.method.value === method}
            class={styles.option}
            onClick={() => (store.method.value = method)}
          >
            <Icon name={paymentLook[method].icon} />
            {methodNames[method]}
          </button>
        ))}
      </div>
    </div>
  );
};

const Left = (): JSX.Element => {
  const store = useAccount();
  const left = Math.max(0, store.debt.value - (store.amount.value ?? 0));
  const flash = useFlash<HTMLElement>(left, "right");
  return (
    <div class={styles.left}>
      <span>Le queda debiendo</span>
      <b ref={flash} class={styles.num}>
        {formatMoney(left)}
      </b>
    </div>
  );
};

// RF-CC-03, RF-CC-05: how much, how, what is left, and which purchases it pays (oldest first).
export const PayForm = (): JSX.Element => (
  <>
    <Amount />
    <Methods />
    <Left />
    <ImputeList />
  </>
);

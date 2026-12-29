// CU-14 RF-CC-03 RF-CC-05
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Field, GroupHead, Help, Icon, MoneyInput, useFlash } from "@modules/ui-kit/client/ui/index";
import { paymentLook } from "@domain/PaymentPill/paymentLook";
import type { AccountPaymentMethod } from "@shared/customers/types";
import { useAccount } from "../useAccount";
import { DebtChangedNotice } from "./DebtChangedNotice";
import { ImputeList } from "./ImputeList";
import text from "@modules/ui-kit/client/theme/text.module.css";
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

// The customer pays what they want: the whole debt comes typed, selected when touched; never more than
// the debt.
const Amount = (): JSX.Element => {
  const store = useAccount();
  return (
    <Field label="Cuánto paga" help={<PartialHelp />}>
      <div class={styles.amount} onFocusIn={(event) => (event.target as HTMLInputElement).select?.()}>
        <MoneyInput
          value={store.amount.value}
          label="Cuánto paga"
          max={store.debt.value}
          onChange={(amount) => (store.amount.value = amount)}
          onEnter={store.pay}
        />
      </div>
    </Field>
  );
};

const Methods = (): JSX.Element => {
  const store = useAccount();
  return (
    <div class={styles.methods}>
      <GroupHead isFlush>Cómo paga</GroupHead>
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
            {paymentLook[method].name}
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
    <div class={`${styles.left} ${text.quiet}`}>
      <span>Le queda debiendo</span>
      <b ref={flash} class={text.num}>
        {formatMoney(left)}
      </b>
    </div>
  );
};

// RF-CC-03, RF-CC-05: how much, how, what is left, and which purchases it pays (oldest first).
export const PayForm = (): JSX.Element => (
  <>
    <DebtChangedNotice />
    <Amount />
    <Methods />
    <Left />
    <ImputeList />
  </>
);

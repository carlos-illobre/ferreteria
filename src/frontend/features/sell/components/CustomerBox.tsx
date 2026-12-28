// CU-09
// RF-VE-03, RF-VE-04: the customer is optional in any sale; the invoice follows it.
import type { JSX } from "preact";
import { useEffect, useRef } from "preact/hooks";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Button, Icon } from "@modules/ui-kit/client/ui/index";
import { initialsOf } from "@shared/customers/initialsOf";
import type { Customer } from "@shared/sell/types";
import { useSell } from "../useSell";
import styles from "./CustomerBox.module.css";

// The debt keeps «$» and the number together.
const accountOf = (customer: Customer): string =>
  customer.canUseAccount
    ? ` · debe ${formatMoney(customer.debt ?? 0).replace(" ", "\u00a0")}`
    : " · sin cuenta";

const Chosen = ({ customer }: { customer: Customer }): JSX.Element => (
  <>
    <span class={styles.av}>{initialsOf(customer.name)}</span>
    <span class={styles.grow}>
      <b>{customer.name}</b>
      <small>{`Factura ${customer.invoiceType}${accountOf(customer)}`}</small>
    </span>
    <span class={`${styles.chip} ${styles.chipIcon}`} data-tip="Cambiar el cliente">
      <Icon name="pencil" size="s" />
    </span>
  </>
);

const Counter = (): JSX.Element => (
  <>
    <span class={styles.av}>
      <Icon name="user-plus" />
    </span>
    <span class={styles.grow}>
      <b>Cliente de mostrador</b>
      <small>Para factura A o cuenta corriente</small>
    </span>
    <span class={styles.chip}>Elegir</span>
  </>
);

export const CustomerBox = (): JSX.Element => {
  const sell = useSell();
  const customer = sell.customer.value;
  const ref = useRef<HTMLDivElement>(null);
  // The chosen customer comes into view, as when the focus goes back to its box.
  useEffect(() => {
    if (customer) ref.current?.scrollIntoView({ block: "nearest" });
  }, [customer]);
  return (
    <div ref={ref} class={styles.cli}>
      <button
        type="button"
        class={`${styles.pick} ${customer ? styles.has : ""}`}
        data-shortcut="sell.customer"
        onClick={() => (sell.customerPick.value = "sale")}
      >
        {customer ? <Chosen customer={customer} /> : <Counter />}
      </button>
      {customer && (
        <Button
          variant="plain"
          size="sm"
          isIcon
          label="Sacar el cliente"
          icon="x"
          onClick={() => sell.setCustomer(null)}
        />
      )}
    </div>
  );
};

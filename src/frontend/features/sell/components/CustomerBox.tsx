// CU-09
// RF-VE-03, RF-VE-04: the customer is optional in any sale; the invoice follows it.
import type { JSX } from "preact";
import { useEffect, useRef } from "preact/hooks";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Button, Icon } from "@modules/ui-kit/client/ui/index";
import { isCutHere } from "@domain/Offline/isCutHere";
import { initialsOf } from "@shared/customers/initialsOf";
import type { Customer } from "@shared/sell/types";
import { useSell } from "../useSell";
import styles from "./CustomerBox.module.css";

// The debt keeps «$» and the number together.
const accountOf = (customer: Customer): string =>
  customer.canUseAccount
    ? ` · debe ${formatMoney(customer.debt ?? 0).replace(" ", "\u00a0")}`
    : " · sin cuenta";

const Chosen = ({ customer, isCut }: { customer: Customer; isCut: boolean }): JSX.Element => (
  <>
    <span class={styles.av}>{initialsOf(customer.name)}</span>
    <span class={styles.grow}>
      <b>{customer.name}</b>
      <small>{`Factura ${customer.invoiceType}${accountOf(customer)}`}</small>
    </span>
    {!isCut && (
      <span class={`${styles.chip} ${styles.chipIcon}`} data-tip="Cambiar el cliente">
        <Icon name="pencil" size="s" />
      </span>
    )}
  </>
);

// Nobody chosen: one quiet line, with nothing that looks like a customer.
// RF-SC-01: the customers are not on the device.
const Nobody = ({ isCut }: { isCut: boolean }): JSX.Element => (
  <>
    <Icon name="user-plus" size="s" />
    <span class={styles.grow}>
      {isCut ? "Sin cliente: para elegir uno hace falta internet" : "Sin cliente"}
    </span>
    {!isCut && <span class={styles.choose}>Elegir</span>}
  </>
);

const whyOf = (customer: Customer | null, isCut: boolean): string | undefined =>
  customer || isCut ? undefined : "Hace falta para factura A o cuenta corriente";

export const CustomerBox = (): JSX.Element => {
  const sell = useSell();
  const customer = sell.customer.value;
  const isCut = isCutHere();
  const ref = useRef<HTMLDivElement>(null);
  // The chosen customer comes into view, as when the focus goes back to its box.
  useEffect(() => {
    if (customer) ref.current?.scrollIntoView({ block: "nearest" });
  }, [customer]);
  return (
    <div ref={ref} class={styles.cli}>
      <button
        type="button"
        class={`${styles.pick} ${customer ? "" : styles.none}`}
        data-shortcut="sell.customer"
        data-tip={whyOf(customer, isCut)}
        disabled={isCut}
        onClick={() => (sell.customerPick.value = "sale")}
      >
        {customer ? <Chosen customer={customer} isCut={isCut} /> : <Nobody isCut={isCut} />}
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

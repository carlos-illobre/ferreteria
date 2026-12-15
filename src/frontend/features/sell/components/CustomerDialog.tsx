import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, Icon, Input, Overlay, useViewport } from "@lib/ui/index";
import { foldText } from "@domain/ProductFinder/foldText";
import type { Customer } from "@shared/sell/types";
import { useSell } from "../useSell";
import type { CustomerPick } from "../createSellStore";
import text from "./sellText.module.css";
import list from "./sellList.module.css";
import styles from "./SellDialog.module.css";

interface CustomerListProps {
  customers: Customer[];
  onPick: (customer: Customer) => void;
}

const CustomerList = ({ customers, onPick }: CustomerListProps): JSX.Element => (
  <div class={list.list}>
    {customers.map((customer) => (
      <button key={customer.id} type="button" class={list.item} onClick={() => onPick(customer)}>
        <span class={list.main}>
          <span class={text.row}>{customer.name}</span>
          <span class={text.quieter}>
            {`Factura ${customer.invoiceType}${customer.canUseAccount ? " · puede llevar a cuenta" : " · sin cuenta"}`}
          </span>
        </span>
        <Icon name="chevron-right" size="s" />
      </button>
    ))}
  </div>
);

// Accents and case aside, every typed word in the name.
const matches = (pick: CustomerPick, query: string): ((customer: Customer) => boolean) => {
  const words = foldText(query).split(/\s+/).filter(Boolean);
  return (customer) =>
    (pick === "sale" || customer.canUseAccount) &&
    words.every((word) => foldText(customer.name).includes(word));
};

const TITLES: Record<CustomerPick, { title: string; subtitle: string }> = {
  sale: { title: "Cliente de la venta", subtitle: "La factura sale según el cliente" },
  account: { title: "¿A cuenta de quién?", subtitle: "Solo los que pueden llevar a cuenta" },
};

// RF-VE-03, RF-VE-04: who the sale is for; on account, only those who can use it.
const CustomerForm = ({ pick }: { pick: CustomerPick }): JSX.Element => {
  const sell = useSell();
  const isPhone = useViewport().isPhone.value;
  const [query, setQuery] = useState("");
  const close = (): void => void (sell.customerPick.value = null);
  const choose = (customer: Customer): void => {
    sell.setCustomer(customer);
    close();
    if (pick === "account") sell.choosePayment("account");
  };
  const found = sell.data.customers.filter(matches(pick, query));
  return (
    <Overlay
      {...TITLES[pick]}
      icon="users"
      foot={
        isPhone ? undefined : (
          <Button variant="plain" onClick={close}>
            Volver
          </Button>
        )
      }
      onClose={close}
    >
      <div class={styles.stack}>
        <Input
          affix={<Icon name="search" size="s" />}
          placeholder="Buscar por nombre"
          value={query}
          onInput={setQuery}
        />
        {found.length ? (
          <CustomerList customers={found} onPick={choose} />
        ) : (
          <p class={text.quiet}>Ningún cliente con ese nombre.</p>
        )}
      </div>
    </Overlay>
  );
};

export const CustomerDialog = (): JSX.Element | null => {
  const pick = useSell().customerPick.value;
  return pick && <CustomerForm pick={pick} />;
};

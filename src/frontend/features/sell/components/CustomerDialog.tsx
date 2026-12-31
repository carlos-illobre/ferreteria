// CU-09 RF-VE-04 RF-CC-01: the customer of the sale, picked from the list or, with «Cambiar clientes», loaded there.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { hasWords } from "@modules/es-ar/shared/hasWords";
import {
  Button,
  Icon,
  List,
  ListItem,
  Overlay,
  SearchField,
  Stack,
  useViewport,
} from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { NewCustomerForm } from "@domain/NewCustomer/NewCustomerForm";
import type { Customer } from "@shared/sell/types";
import { useSell } from "../useSell";
import type { CustomerPick } from "../createSell";
import text from "@modules/ui-kit/client/theme/text.module.css";

interface CustomerListProps {
  customers: Customer[];
  onPick: (customer: Customer) => void;
}

// Its small «›» stays at the end, not the List's own chevron.
const CustomerList = ({ customers, onPick }: CustomerListProps): JSX.Element => (
  <List>
    {customers.map((customer) => (
      <ListItem
        key={customer.id}
        end={<Icon name="chevron-right" size="s" />}
        onClick={() => onPick(customer)}
      >
        <span class={text.row}>{customer.name}</span>
        <span class={text.quieter}>
          {`Factura ${customer.invoiceType}${customer.canUseAccount ? " · puede llevar a cuenta" : " · sin cuenta"}`}
        </span>
      </ListItem>
    ))}
  </List>
);

// Accents and case aside, every typed word in the name.
const matches =
  (pick: CustomerPick, query: string) =>
  (customer: Customer): boolean =>
    (pick === "sale" || customer.canUseAccount) && hasWords(customer.name, query);

const TITLES: Record<CustomerPick, { title: string; subtitle: string }> = {
  sale: { title: "Cliente de la venta", subtitle: "La factura sale según el cliente" },
  account: { title: "¿A cuenta de quién?", subtitle: "Solo los que pueden llevar a cuenta" },
};

interface PickCustomerProps {
  pick: CustomerPick;
  close: () => void;
  // RF-CC-01: «Nuevo cliente», with the name searched when nobody has it.
  onNew: (name: string) => void;
}

// The phone's sheet closes by itself.
const useBack = (onBack: () => void): JSX.Element | undefined =>
  useViewport().isPhone.value ? undefined : (
    <Button variant="plain" onClick={onBack}>
      Volver
    </Button>
  );

const NewButton = ({ onClick }: { onClick: () => void }): JSX.Element | null =>
  canDo("customers.edit") ? (
    <Button variant="soft" icon="user-plus" isBlock onClick={onClick}>
      Nuevo cliente
    </Button>
  ) : null;

// RF-VE-03, RF-VE-04: who the sale is for; on account, only those who can use it.
const PickCustomer = ({ pick, close, onNew }: PickCustomerProps): JSX.Element => {
  const sell = useSell();
  const [query, setQuery] = useState("");
  const choose = (customer: Customer): void => {
    sell.setCustomer(customer);
    close();
    if (pick === "account") sell.choosePayment("account");
  };
  const found = sell.data.customers.filter(matches(pick, query));
  return (
    <Overlay {...TITLES[pick]} icon="users" foot={useBack(close)} onClose={close}>
      <Stack>
        <SearchField size="sm" placeholder="Buscar por nombre" value={query} onInput={setQuery} />
        {found.length ? (
          <CustomerList customers={found} onPick={choose} />
        ) : (
          <p class={text.quiet}>Ningún cliente con ese nombre.</p>
        )}
        <NewButton onClick={() => onNew(found.length ? "" : query.trim())} />
      </Stack>
    </Overlay>
  );
};

const PickOrAdd = ({ pick }: { pick: CustomerPick }): JSX.Element => {
  const sell = useSell();
  const [newName, setNewName] = useState<string | null>(null);
  const close = (): void => void (sell.customerPick.value = null);
  if (newName === null) return <PickCustomer pick={pick} close={close} onNew={setNewName} />;
  return (
    <NewCustomerForm
      name={newName}
      onSave={(fields) => {
        close();
        void sell.addCustomer(fields, pick);
      }}
      onClose={() => setNewName(null)}
    />
  );
};

export const CustomerDialog = (): JSX.Element | null => {
  const pick = useSell().customerPick.value;
  return pick && <PickOrAdd pick={pick} />;
};

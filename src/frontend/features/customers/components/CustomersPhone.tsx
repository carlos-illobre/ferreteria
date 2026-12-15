// CU-14 RF-CC-01 RF-CC-02 RF-CC-07
import type { JSX } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import {
  ActionBar,
  Button,
  CountUp,
  Disclosure,
  Facts,
  GroupHead,
  Hero,
  List,
  ListItem,
  SearchField,
} from "@lib/ui/index";
import { debtSummary } from "../debtSummary";
import { useCustomers } from "../useCustomers";
import { CustomerAvatar } from "./CustomerAvatar";
import { CustomerDebt } from "./CustomerDebt";
import { CustomersEmpty } from "./CustomersEmpty";
import { useOpenCustomer } from "./CustomersTable";
import { FilterChips } from "./FilterChips";
import text from "./customersText.module.css";
import styles from "./CustomersPhone.module.css";

// RNF-06: who owes the most and what came in each month, also on the phone, folded under the total.
const Total = (): JSX.Element => {
  const customers = useCustomers();
  const summary = debtSummary(customers.customers.value);
  return (
    <div class={styles.card}>
      <div class={styles.total}>
        <Hero label="Te deben">
          <CountUp value={summary.total} />
        </Hero>
        <span class={text.quiet}>{`${summary.debtors} clientes`}</span>
      </div>
      <Disclosure summary="Los que más deben y lo cobrado">
        <div class={styles.stack}>
          <Facts rows={summary.top.map(({ name, debt }) => [name, formatMoney(debt)] as const)} />
          <GroupHead class={styles.head}>Cobrado por mes</GroupHead>
          <Facts
            rows={customers.data.collected.map(({ month, amount }) => [month, formatMoney(amount)] as const)}
          />
        </div>
      </Disclosure>
    </div>
  );
};

const Items = (): JSX.Element => {
  const customers = useCustomers();
  const open = useOpenCustomer();
  return (
    <List>
      {customers.shown.value.map((customer) => (
        <ListItem
          key={customer.id}
          lead={<CustomerAvatar customer={customer} />}
          end={<CustomerDebt customer={customer} />}
          onClick={(event) => open(customer, event.currentTarget as Element)}
        >
          <span
            class={text.row}
            data-row-name
            data-back-target={customers.openId.value === customer.id || undefined}
          >
            {customer.name}
          </span>
          <span
            class={text.quieter}
          >{`${customer.lastPurchase}${customer.isBlocked ? " · Bloqueado" : ""}`}</span>
        </ListItem>
      ))}
    </List>
  );
};

// The phone: the same as the computer in one column; search and «Agregar» at hand in the bar.
export const CustomersPhone = (): JSX.Element => {
  const customers = useCustomers();
  return (
    <div class={styles.stack}>
      <Total />
      <FilterChips />
      {customers.shown.value.length ? <Items /> : <CustomersEmpty />}
      <ActionBar>
        <SearchField
          class={styles.grow}
          value={customers.query.value}
          placeholder="Buscá un cliente"
          onInput={customers.search}
        />
        <Button
          variant="primary"
          size="lg"
          class={styles.add}
          onClick={() => (customers.isAdding.value = true)}
        >
          Agregar un cliente
        </Button>
      </ActionBar>
    </div>
  );
};

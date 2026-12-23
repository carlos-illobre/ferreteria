// CU-14 RF-CC-01 RF-CC-02 RF-CC-07 RF-US-22
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { canDo } from "@domain/Access/canDo";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import {
  ActionBar,
  Button,
  Card,
  CardBody,
  CountUp,
  Disclosure,
  Facts,
  GroupHead,
  Hero,
  List,
  ListItem,
  SearchField,
  Stack,
} from "@modules/ui-kit/client/ui/index";
import { debtSummary } from "../debtSummary";
import { useCustomers } from "../useCustomers";
import { CustomerAvatar } from "./CustomerAvatar";
import { CustomerDebt } from "./CustomerDebt";
import { CustomersEmpty } from "./CustomersEmpty";
import { useOpenCustomer } from "./CustomersTable";
import { FilterChips } from "./FilterChips";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./CustomersPhone.module.css";

// RNF-06: who owes the most and what came in each month, also on the phone, folded under the total.
const Total = (): JSX.Element => {
  const customers = useCustomers();
  const summary = debtSummary(customers.customers.value);
  return (
    <Card>
      <CardBody gap="s2">
        <div class={styles.total}>
          <Hero label="Te deben">
            <CountUp value={summary.total} />
          </Hero>
          <span class={text.quiet}>{countText(summary.debtors, "cliente")}</span>
        </div>
        <Disclosure summary="Los que más deben y lo cobrado">
          <Stack>
            <Facts rows={summary.top.map(({ name, debt }) => [name, formatMoney(debt)] as const)} />
            <GroupHead isFlush>Cobrado por mes</GroupHead>
            <Facts
              rows={customers.data.collected.map(
                ({ month, amount }) => [month, formatMoney(amount)] as const,
              )}
            />
          </Stack>
        </Disclosure>
      </CardBody>
    </Card>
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
          onClick={() => open(customer)}
        >
          <span class={text.row}>{customer.name}</span>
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
    <Stack>
      <Total />
      <FilterChips />
      {customers.shown.value.length ? <Items /> : <CustomersEmpty />}
      <ActionBar>
        <SearchField
          class={styles.grow}
          value={customers.query.value}
          // What fits beside «Agregar un cliente»; read aloud in full.
          placeholder="Buscá"
          inputProps={{ label: "Buscá un cliente" }}
          onInput={customers.search}
        />
        {canDo("customers.edit") && (
          <Button
            variant="primary"
            size="lg"
            class={styles.add}
            onClick={() => (customers.isAdding.value = true)}
          >
            Agregar un cliente
          </Button>
        )}
      </ActionBar>
    </Stack>
  );
};

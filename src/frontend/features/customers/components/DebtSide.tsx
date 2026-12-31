// CU-14 RF-CC-01 RF-CC-02 RF-CC-04 RF-CC-06 RF-US-22
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { canDo } from "@domain/Access/canDo";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import {
  Bars,
  Button,
  Card,
  CardBody,
  CountUp,
  GroupHead,
  Help,
  Hero,
  MeterRows,
  Notice,
} from "@modules/ui-kit/client/ui/index";
import type { CustomerSummary } from "@shared/customers/types";
import { collectedBars, debtSummary } from "../debtSummary";
import { useCustomers } from "../useCustomers";
import styles from "./DebtSide.module.css";

const TopDebtors = ({ top }: { top: CustomerSummary[] }): JSX.Element => (
  <MeterRows
    head={<GroupHead isFlush>Los que más deben</GroupHead>}
    rows={top.map((customer) => ({
      key: customer.id,
      label: <span class={styles.name}>{customer.name}</span>,
      amount: formatMoney(customer.debt),
      value: customer.debt,
      meterLabel: customer.name,
    }))}
  />
);

const Collected = (): JSX.Element => (
  <div class={styles.collected}>
    <div class={styles.row}>
      <GroupHead isFlush>Cobrado por mes</GroupHead>
      <Help title="Cobrado por mes">
        Lo que pagaron los clientes de cuenta corriente en cada mes, menos lo que se les devolvió.
      </Help>
    </div>
    <Bars items={collectedBars(useCustomers().data.collected)} class={styles.bars} />
  </div>
);

const Overdue = ({ customer }: { customer: CustomerSummary }): JSX.Element => (
  <Notice tone="urgent" icon="clock-alert" isInline iconSize="m">
    {`«${customer.name}» no paga hace ${customer.daysWithoutPaying ?? 0} días y está bloqueado. `}
    <Help title="Bloqueado">
      <p>
        Un cliente <b>bloqueado</b> no puede llevar más a cuenta, pero se le sigue pudiendo cobrar lo que
        debe.
      </p>
      <p>Su historial no se borra.</p>
    </Help>
  </Notice>
);

const DebtHelp = (): JSX.Element => (
  <Help title="Al precio de hoy" width={340}>
    <p>
      Lo que debe se calcula <b>al precio de hoy</b>: se guardan los productos y las cantidades que se llevó,
      no el precio del día que los llevó.
    </p>
    <p>Por eso la deuda sube cuando sube la lista del proveedor.</p>
  </Help>
);

// How much the customers owe in all, who owes the most, what came in each month, and who to chase;
// «Agregar un cliente» at the foot, with «Cambiar clientes».
export const DebtSide = (): JSX.Element => {
  const customers = useCustomers();
  const summary = debtSummary(customers.customers.value);
  const add = (
    <Button
      variant="primary"
      size="lg"
      isBlock
      icon="user-plus"
      data-shortcut="customers.add"
      onClick={() => (customers.isAdding.value = true)}
    >
      <span>Agregar un cliente</span>
    </Button>
  );
  return (
    <Card
      tag="aside"
      isScroll
      isPop
      isFootStacked
      {...(canDo("customers.edit") && { foot: add, footHint: "Solo hace falta el nombre" })}
    >
      <CardBody gap="s4" class={styles.side}>
        <Hero
          label="Te deben en total"
          help={<DebtHelp />}
          note={`${countText(summary.debtors, "cliente")}, al precio de hoy`}
        >
          <CountUp value={summary.total} />
        </Hero>
        {summary.top.length > 0 && <TopDebtors top={summary.top} />}
        <Collected />
        {summary.overdue.map((customer) => (
          <Overdue key={customer.id} customer={customer} />
        ))}
      </CardBody>
    </Card>
  );
};

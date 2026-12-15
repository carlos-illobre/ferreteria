// CU-14 RF-CC-01 RF-CC-02 RF-CC-04 RF-CC-06
import type { JSX } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import { Bars, Button, CountUp, GroupHead, Help, Hero, Icon, Meter, Notice } from "@lib/ui/index";
import type { CustomerSummary } from "@shared/customers/types";
import { collectedBars, debtSummary } from "../debtSummary";
import { useCustomers } from "../useCustomers";
import styles from "./DebtSide.module.css";

const TopDebtors = ({ top }: { top: CustomerSummary[] }): JSX.Element => (
  <div class={styles.top}>
    <GroupHead class={styles.head}>Los que más deben</GroupHead>
    {top.map((customer) => (
      <div key={customer.id}>
        <div class={styles.line}>
          <span class={styles.name}>{customer.name}</span>
          <span class={styles.amount}>{formatMoney(customer.debt)}</span>
        </div>
        <Meter
          value={Math.round((100 * customer.debt) / (top[0]?.debt ?? 1))}
          tone="brand"
          label={customer.name}
        />
      </div>
    ))}
  </div>
);

const Collected = (): JSX.Element => (
  <div class={styles.collected}>
    <div class={styles.row}>
      <GroupHead class={styles.head}>Cobrado por mes</GroupHead>
      <Help title="Cobrado por mes">Lo que pagaron los clientes de cuenta corriente en cada mes.</Help>
    </div>
    <Bars items={collectedBars(useCustomers().data.collected)} class={styles.bars} />
  </div>
);

const Overdue = ({ customer }: { customer: CustomerSummary }): JSX.Element => (
  <Notice tone="urgent" icon="clock-alert" isInline class={styles.overdue}>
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

// How much the customers owe in all, who owes the most, what came in each month, and who to chase
// (docs/ux/maqueta customers.html renderDesk); «Agregar un cliente» at the foot.
export const DebtSide = (): JSX.Element => {
  const customers = useCustomers();
  const summary = debtSummary(customers.customers.value);
  return (
    <aside class={styles.side}>
      <div class={styles.body}>
        <Hero
          label="Te deben en total"
          help={<DebtHelp />}
          note={`${summary.debtors} clientes, al precio de hoy`}
        >
          <CountUp value={summary.total} />
        </Hero>
        {summary.top.length > 0 && <TopDebtors top={summary.top} />}
        <Collected />
        {summary.overdue.map((customer) => (
          <Overdue key={customer.id} customer={customer} />
        ))}
      </div>
      <div class={styles.foot}>
        <Button variant="primary" size="lg" isBlock onClick={() => (customers.isAdding.value = true)}>
          <Icon name="user-plus" />
          <span>Agregar un cliente</span>
        </Button>
        <span class={styles.hint}>Solo hace falta el nombre</span>
      </div>
    </aside>
  );
};

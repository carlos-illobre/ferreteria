// CU-14 RF-CC-02 RF-CC-04
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Card, CardBody, CountUp, Help, Hero, Pill, Stack } from "@modules/ui-kit/client/ui/index";
import { debtNote, invoiceText, lastPaymentAmount, lastPaymentText, takenTotal } from "../accountText";
import { useAccount } from "../useAccount";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./CustomerDesktop.module.css";

export const TodayHelp = (): JSX.Element => (
  <Help title="Por qué al precio de hoy" width={360}>
    <p>
      Lo que el cliente se llevó se guarda como <b>productos y cantidades</b>, no como plata.
    </p>
    <p>
      Cuando paga, se cobra <b>al precio de hoy</b> de cada producto: así, si la lista del proveedor subió, no
      perdés plata.
    </p>
    <p>
      Si se vendió con <b>precio a mano</b>, a ese precio se le suma lo que subió el costo desde la venta.
    </p>
    <p>Tocá cualquier renglón para ver la cuenta.</p>
  </Help>
);

const DebtCard = (): JSX.Element => {
  const store = useAccount();
  const account = store.account.value;
  return (
    <Card>
      <CardBody class={styles.headBody}>
        <Hero label="Debe hoy" help={<TodayHelp />}>
          <CountUp value={store.debt.value} />
        </Hero>
        <span class={text.quiet}>{debtNote(account, store.purchases.value)}</span>
        <Pill tone="brand" size="lg" icon="receipt" class={styles.invoice}>
          {/* Each part whole on its line: a narrow card puts the CUIT under «Factura A». */}
          {invoiceText(account)
            .split(" · ")
            .map((part, index, parts) => (
              <span key={part}>{index < parts.length - 1 ? `${part} ·` : part}</span>
            ))}
        </Pill>
      </CardBody>
    </Card>
  );
};

const FactCard = ({ label, value, note }: { label: string; value: string; note: string }): JSX.Element => (
  <Card>
    <CardBody class={styles.headBody}>
      <span class={styles.label}>{label}</span>
      <span class={`${styles.number} ${text.num}`}>{value}</span>
      <span class={text.quieter}>{note}</span>
    </CardBody>
  </Card>
);

// What the customer owes today, what it cost when it was taken, and the last payment.
export const DebtCards = (): JSX.Element => {
  const store = useAccount();
  const account = store.account.value;
  const then = takenTotal(account);
  const rise = store.debt.value - then;
  return (
    <Stack isStaggered class={styles.head}>
      <DebtCard />
      <FactCard
        label="Cuando lo llevó"
        value={formatMoney(then)}
        note={account.lines.length ? `Subió ${formatMoney(rise)} por la lista nueva` : "—"}
      />
      <FactCard label="Último pago" value={lastPaymentAmount(account)} note={lastPaymentText(account)} />
    </Stack>
  );
};

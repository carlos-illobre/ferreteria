// CU-16 RF-RE-02
import type { ComponentChildren, JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { GroupHead, Meter, Pill } from "@modules/ui-kit/client/ui/index";
import { PaymentPill } from "@domain/PaymentPill/PaymentPill";
import { paymentLook } from "@domain/PaymentPill/paymentLook";
import { useReports } from "../useReports";
import { BusinessBoxes } from "./BusinessBoxes";
import styles from "./BusinessPanel.module.css";

interface ShareRowProps {
  name: ComponentChildren;
  amount: number;
  // Of the period's sales, 0 to 1.
  share: number;
  // How much of the meter the share fills (a payment method is a small part: it is drawn bigger).
  scale: number;
}

const ShareRow = ({ name, amount, share, scale }: ShareRowProps): JSX.Element => (
  <div class={styles.row}>
    {name}
    <Meter value={Math.min(100, Math.round(share * scale))} class={styles.meter} />
    <b class={text.num}>{formatMoney(amount)}</b>
  </div>
);

const Sales = (): JSX.Element => {
  const { payments, sales, invoiceA, invoiceB } = useReports().report.value;
  const shareOf = (amount: number): number => (sales ? amount / sales : 0);
  return (
    <div class={styles.col}>
      <GroupHead isFlush>Por medio de pago</GroupHead>
      {payments.map(({ method, name, amount }) => (
        <ShareRow
          key={method}
          name={<PaymentPill tone={paymentLook[method].tone}>{name}</PaymentPill>}
          {...{ amount, share: shareOf(amount), scale: 250 }}
        />
      ))}
      <GroupHead class={styles.second}>Por factura</GroupHead>
      <ShareRow
        name={<Pill tone="outline">Factura A</Pill>}
        {...{ amount: invoiceA, share: shareOf(invoiceA), scale: 100 }}
      />
      <ShareRow
        name={<Pill tone="outline">Factura B</Pill>}
        {...{ amount: invoiceB, share: shareOf(invoiceB), scale: 100 }}
      />
    </div>
  );
};

// RF-RE-02: the numbers to know whether the business pays: sales by payment method and invoice,
// purchases, payments and collections, debts and open anomalies.
export const BusinessPanel = (): JSX.Element => (
  <div class={styles.grid}>
    <Sales />
    <BusinessBoxes />
  </div>
);

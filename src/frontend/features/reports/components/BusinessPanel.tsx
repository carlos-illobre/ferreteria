// CU-16 RF-RE-02 RF-RE-06
import type { JSX } from "preact";
import { GroupHead, Pill } from "@modules/ui-kit/client/ui/index";
import { PaymentPill } from "@domain/PaymentPill/PaymentPill";
import { paymentLook } from "@domain/PaymentPill/paymentLook";
import { useReports } from "../useReports";
import { BusinessBoxes } from "./BusinessBoxes";
import { SellerShares } from "./SellerShares";
import { ShareRow } from "./ShareRow";
import styles from "./BusinessPanel.module.css";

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
      <SellerShares />
    </div>
  );
};

// RF-RE-02: the numbers to know whether the business pays: sales by payment method, invoice and who sold,
// purchases, payments and collections, debts and open anomalies.
export const BusinessPanel = (): JSX.Element => (
  <div class={styles.grid}>
    <Sales />
    <BusinessBoxes />
  </div>
);

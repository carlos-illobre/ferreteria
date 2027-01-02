// CU-09
// RF-PR-06: the lines are added, the payment surcharge applied and only then the total rounded up.
import type { ComponentChildren, JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { formatPercent } from "@modules/es-ar/shared/formatPercent";
import { StepList, StepRow } from "@modules/ui-kit/client/ui/index";
import { useSell } from "../useSell";
import { OldPrice } from "./OldPrice";
import { WhyLine } from "./WhyLine";
import styles from "./TotalWhy.module.css";

export interface WhyStepsProps {
  // Next to the big total it is not repeated; the phone sheet has no total above, so it shows it.
  hasTotal: boolean;
}

const WhyStep = (props: {
  label: ComponentChildren;
  amount: string;
  class?: string | undefined;
}): JSX.Element => (
  <StepRow label={props.label} amount={props.amount} class={`${styles.step} ${props.class ?? ""}`} isPublic />
);

// RF-PR-15: how much of the sum is VAT, each rate on its own: part of it, not one more step. The eye hides it.
const SumLabel = (): JSX.Element => {
  const sell = useSell();
  return (
    <>
      Suma de los productos
      {sell.vatOf(sell.lines.value).map(({ rate, vat }) => (
        <span key={rate} class={styles.vat}>
          {`IVA ${formatPercent(rate)} incluido: `}
          <span class={styles.vatAmount}>{formatMoney(vat)}</span>
        </span>
      ))}
    </>
  );
};

// RF-PR-13: the total before the new prices, struck through, next to the new one.
const TotalAmount = ({ total }: { total: number }): JSX.Element => (
  <>
    <OldPrice value={useSell().oldTotal.value} class={styles.oldTotal} />
    {formatMoney(total)}
  </>
);

export const WhySteps = ({ hasTotal }: WhyStepsProps): JSX.Element => {
  const sell = useSell();
  const payment = sell.payment.value;
  const { withSurcharge, total } = sell.totalWith(payment);
  const rounding = total - withSurcharge;
  return (
    <StepList class={styles.list}>
      {sell.lines.value.map((line) => (
        <WhyLine key={line.productId} line={line} />
      ))}
      <WhyStep class={styles.sum} label={<SumLabel />} amount={formatMoney(sell.subtotal.value)} />
      {payment.surcharge !== 0 && (
        <WhyStep
          label={`+ ${formatPercent(payment.surcharge)} de recargo (${payment.name})`}
          amount={formatMoney(withSurcharge)}
        />
      )}
      {rounding >= 0.5 && <WhyStep label="Redondeo hacia arriba" amount={`+ ${formatMoney(rounding)}`} />}
      {hasTotal && (
        <StepRow
          class={`${styles.step} ${styles.total}`}
          label="Total"
          amount={sell.pendingCount.value ? "—" : <TotalAmount total={total} />}
          isTotal
          isPublic
        />
      )}
    </StepList>
  );
};

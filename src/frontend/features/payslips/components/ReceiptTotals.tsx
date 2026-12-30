// RF-RS-31 RF-RS-59: whose receipt it is, what they are paid in hand and what it costs the business.
import type { JSX } from "preact";
import type { ReceiptDetail } from "@modules/payslip/shared/receiptViews";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Card, CardBody, Facts, Hero, Notice } from "@modules/ui-kit/client/ui/index";
import { monthText } from "../monthText";
import { plainName } from "@shared/payslips/plainName";
import { Cents } from "./Cents";
import { ReceiptPill } from "./ReceiptPill";
import styles from "../Payslips.module.css";

const Amounts = ({ totals }: { totals: NonNullable<ReceiptDetail["totals"]> }): JSX.Element => (
  <>
    <Hero label="Cobra en mano" size="md">
      <Cents cents={totals.net} />
    </Hero>
    <Facts
      rows={[
        ["Bruto", <Cents cents={totals.gross} />],
        ["Descuentos", <Cents cents={-totals.deductions} />],
        ["Le cuesta al comercio", <Cents class={text.row} cents={totals.cost} />],
      ]}
    />
  </>
);

export const ReceiptTotals = ({ receipt }: { receipt: ReceiptDetail }): JSX.Element => {
  const { employeeName, month, totals, replaces, voidReason } = receipt;
  return (
    <Card>
      <CardBody>
        <div class={styles.bar}>
          <span
            class={`${text.row} ${styles.grow}`}
          >{`${plainName(employeeName)} · ${monthText(month)}`}</span>
          <ReceiptPill receipt={receipt} />
        </div>
        {totals ? <Amounts totals={totals} /> : <span class={text.quiet}>Faltan datos para calcularlo.</span>}
        {replaces && (
          <Notice isInline icon="info">
            {`Reemplaza al N.º ${Number(replaces)}, que se anuló.`}
          </Notice>
        )}
        {voidReason && (
          <Notice isInline tone="error" icon="ban">
            {`Se anuló: ${voidReason}`}
          </Notice>
        )}
      </CardBody>
    </Card>
  );
};

// CU-26 RF-RS-12 RF-RS-41: an issued or voided receipt: its sheet, its totals and what can be done with it.
import type { JSX } from "preact";
import { Columns, MoreBelow, Stack, useViewport } from "@modules/ui-kit/client/ui/index";
import type { OpenReceipt } from "../createReceipt";
import { IssuedActions } from "./IssuedActions";
import { ReceiptSheet } from "./ReceiptSheet";
import { ReceiptTotals } from "./ReceiptTotals";
import { useReceiptPdf } from "./useReceiptPdf";
import styles from "../Payslips.module.css";

export const IssuedReceipt = ({ open }: { open: OpenReceipt }): JSX.Element => {
  const receipt = open.receipt.value;
  const pdf = useReceiptPdf(receipt);
  const actions = (
    <>
      <ReceiptTotals receipt={receipt} />
      <IssuedActions {...{ open, pdf }} />
    </>
  );
  const sheet = <ReceiptSheet {...{ receipt, pdf }} />;
  if (useViewport().isPhone.value)
    return (
      <Stack isOneColumn>
        {actions}
        {sheet}
      </Stack>
    );
  const side = (
    <>
      <Stack isOneColumn class={`${styles.scroll} ${styles.top}`}>
        {actions}
      </Stack>
      <MoreBelow over="page" />
    </>
  );
  return (
    <Columns sideWidth="400px" mainRows="minmax(0, 1fr)" side={side}>
      {sheet}
      <MoreBelow />
    </Columns>
  );
};

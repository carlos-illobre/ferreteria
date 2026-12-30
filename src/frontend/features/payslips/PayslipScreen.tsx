// CU-26 RF-RS-02 RF-RS-03 RF-RS-13 RF-RS-16 RF-RS-24 to RF-RS-27 RF-RS-28 RF-RS-59 to RF-RS-62: Recibo de sueldo: its lines, its totals, what happened
// in the month and the next step; issued, its sheet.
import type { JSX } from "preact";
import { useMemo, useState } from "preact/hooks";
import { useRoute } from "preact-iso";
import { canDo } from "@domain/Access/canDo";
import type { ReceiptDetail, ReceiptLine } from "@modules/payslip/shared/receiptViews";
import { ActionBar, Columns, MoreBelow, Stack, useViewport } from "@modules/ui-kit/client/ui/index";
import type { ReceiptData } from "@shared/payslips/types";
import { correctLine, getReceipt } from "./api";
import { CorrectDialog } from "./components/CorrectDialog";
import { IssuedReceipt } from "./components/IssuedReceipt";
import { MonthAmountsCard } from "./components/MonthAmountsCard";
import { MonthNewsCard } from "./components/MonthNewsCard";
import { PayrollScreen } from "./components/PayrollScreen";
import { BackActions, MainAction } from "./components/ReceiptActions";
import { ReceiptLines } from "./components/ReceiptLines";
import { ReceiptStopNotices } from "./components/ReceiptStopNotices";
import { ReceiptTotals } from "./components/ReceiptTotals";
import { createReceipt, type OpenReceipt } from "./createReceipt";
import styles from "./Payslips.module.css";

const canCorrect = ({ status }: ReceiptDetail): boolean =>
  (status === "review" || status === "approved") && canDo("payroll.review");

const Lines = ({ open }: { open: OpenReceipt }): JSX.Element => {
  const [line, setLine] = useState<ReceiptLine | null>(null);
  const receipt = open.receipt.value;
  const words = { failed: "No se pudo guardar la corrección", saved: "Se calculó de nuevo" };
  return (
    <>
      <ReceiptLines receipt={receipt} onCorrect={canCorrect(receipt) ? setLine : null} />
      {line && (
        <CorrectDialog
          {...{ receipt, line }}
          onSave={(correction) =>
            void open.act((ref, key) => correctLine({ ...ref, correction }, key), words)
          }
          onClose={() => setLine(null)}
        />
      )}
    </>
  );
};

const News = ({ open }: { open: OpenReceipt }): JSX.Element | null =>
  open.receipt.value.status === "draft" && canDo("payroll.manage") ? <MonthNewsCard open={open} /> : null;

// The computer's column beside the lines.
const Side = ({ open }: { open: OpenReceipt }): JSX.Element => (
  <>
    <Stack isOneColumn class={`${styles.scroll} ${styles.top}`}>
      <ReceiptTotals receipt={open.receipt.value} />
      <ReceiptStopNotices open={open} />
      <MainAction open={open} />
      <News open={open} />
      <MonthAmountsCard open={open} />
      <BackActions open={open} />
    </Stack>
    <MoreBelow over="page" />
  </>
);

const OpenLines = ({ open }: { open: OpenReceipt }): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const receipt = open.receipt.value;
  if (isPhone)
    return (
      <Stack isOneColumn>
        <ReceiptTotals receipt={receipt} />
        <ReceiptStopNotices open={open} />
        <News open={open} />
        <MonthAmountsCard open={open} />
        <Lines open={open} />
        <BackActions open={open} />
        <ActionBar>
          <div class={styles.grow}>
            <MainAction open={open} />
          </div>
        </ActionBar>
      </Stack>
    );
  return (
    <Columns sideWidth="400px" mainRows="minmax(0, 1fr)" side={<Side open={open} />}>
      <Lines open={open} />
    </Columns>
  );
};

// Once it has its number it is closed: its sheet takes the place of the lines (RF-RS-12).
const Opened = ({ first }: { first: ReceiptData }): JSX.Element => {
  const open = useMemo(() => createReceipt(first), [first]);
  const Shown = open.receipt.value.number === null ? OpenLines : IssuedReceipt;
  return <Shown open={open} />;
};

export const PayslipScreen = (): JSX.Element => {
  const id = useRoute().params["id"] ?? "";
  return (
    <PayrollScreen load={() => getReceipt(id)} of={id}>
      {(first) => <Opened first={first} />}
    </PayrollScreen>
  );
};

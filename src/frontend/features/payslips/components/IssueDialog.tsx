// CU-26 RF-RS-28 RF-RS-29 RF-RS-33 RF-RS-46: «Emitir»: when it was paid and the last deposit of contributions. The day it is issued and its
// number are not asked. Whoever issues it confirms who they are.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import { DateField, Facts, Field, Notice } from "@modules/ui-kit/client/ui/index";
import type { ReceiptData } from "@shared/payslips/types";
import { issueReceipt } from "../api";
import type { OpenReceipt } from "../createReceipt";
import { depositDates } from "../depositDates";
import { monthWords } from "../monthWords";
import { subtitleOf } from "../subtitleOf";
import { SaveDialog } from "./SaveDialog";
import styles from "../Payslips.module.css";

export interface ReceiptDialogProps {
  open: OpenReceipt;
  onClose: () => void;
}

interface Deposit {
  on: string;
  month: string;
}
interface DepositMonthProps {
  deposit: Deposit;
  today: string;
  // The oldest one it may be of.
  min: string;
  onPick: (month: string) => void;
}

const DepositMonth = ({ deposit, today, min, onPick }: DepositMonthProps): JSX.Element => (
  <Field label="De qué mes es ese depósito" for="deposit-month">
    <DateField
      {...{ kind: "month", id: "deposit-month", label: "De qué mes es ese depósito", value: deposit.month }}
      {...{ today, min, max: deposit.on.slice(0, 7), onPick }}
    />
  </Field>
);

const closed = (
  <Notice isInline icon="lock">
    Una vez emitido no se cambia. Si está mal, se anula y se hace otro.
  </Notice>
);

interface DatesProps {
  receipt: ReceiptData;
  paidOn: string;
  deposit: Deposit | null;
  onPaid: (day: string) => void;
  onDeposit: (deposit: Deposit) => void;
}

const Dates = ({ receipt, paidOn, deposit, onPaid, onDeposit }: DatesProps): JSX.Element => {
  const { month, today } = receipt;
  const { min, usualMonth } = depositDates(month);
  return (
    <>
      <div class={styles.dates}>
        <Field label="Se pagó el" for="paid-on">
          <DateField
            {...{ id: "paid-on", label: "Se pagó el", value: paidOn, today }}
            {...{ min: `${month}-01`, max: today, onPick: onPaid }}
          />
        </Field>
        <Field label="Último depósito de aportes" for="deposited-on">
          <DateField
            {...{ id: "deposited-on", label: "Último depósito de aportes", value: deposit && deposit.on }}
            {...{ today, min, max: today }}
            onPick={(on) => onDeposit({ on, month: usualMonth(on) })}
          />
        </Field>
      </div>
      {deposit && (
        <DepositMonth
          {...{ deposit, today, min: min.slice(0, 7) }}
          onPick={(picked) => onDeposit({ ...deposit, month: picked })}
        />
      )}
    </>
  );
};

export const IssueDialog = ({ open, onClose }: ReceiptDialogProps): JSX.Element => {
  const receipt = open.receipt.value;
  const [paidOn, setPaidOn] = useState(receipt.today);
  const [deposit, setDeposit] = useState<Deposit | null>(null);
  const issue = (lastDeposit: Deposit): void =>
    void open.decide((ref, key) => issueReceipt({ ...ref, payment: { paidOn, lastDeposit } }, key), {
      ...{ failed: "No se pudo emitir el recibo", saved: "Recibo emitido" },
    });
  return (
    <SaveDialog
      {...{ title: "Emitir el recibo", subtitle: subtitleOf(receipt), icon: "receipt-text", onClose }}
      {...{ saveText: "Emitir", saveLook: { variant: "primary", icon: "fingerprint" } }}
      problems={deposit ? [] : [{ id: "deposited-on", name: "el último depósito de aportes" }]}
      onSave={() => deposit && issue(deposit)}
    >
      <Dates {...{ receipt, paidOn, deposit, onPaid: setPaidOn, onDeposit: setDeposit }} />
      <Facts
        rows={[
          ["Fecha de emisión", `${dayMonthYear(receipt.today)}, la pone la aplicación`],
          ["Número", receipt.nextNumber],
        ]}
      />
      {closed}
    </SaveDialog>
  );
};

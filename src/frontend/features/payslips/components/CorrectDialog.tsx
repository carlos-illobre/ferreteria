// RF-RS-26: what somebody writes over a line, with its reason; what was worked out is kept, and it goes back to it.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import type { ReceiptDetail, ReceiptLine } from "@modules/payslip/shared/receiptViews";
import { Button, Facts, Notice } from "@modules/ui-kit/client/ui/index";
import type { CorrectLine } from "@shared/payslips/types";
import { amountProblems } from "../amountProblems";
import { correctionOf } from "../correctionOf";
import { formatCents } from "../formatCents";
import { plainName } from "../plainName";
import { reasonProblems } from "../reasonProblems";
import { AmountField } from "./AmountField";
import { Cents } from "./Cents";
import { SaveDialog } from "./SaveDialog";
import { TextField } from "./TextField";

export interface CorrectDialogProps {
  receipt: ReceiptDetail;
  line: ReceiptLine;
  onSave: (correction: CorrectLine["correction"]) => void;
  onClose: () => void;
}

const BackButton = ({ onBack }: { onBack: () => void }): JSX.Element => (
  <Button variant="plain" onClick={onBack}>
    Volver a lo calculado
  </Button>
);
const again = (
  <Notice isInline icon="calculator">
    Los descuentos y los totales se calculan de nuevo.
  </Notice>
);

const Origin = ({ line }: { line: ReceiptLine }): JSX.Element => (
  <Facts
    rows={[
      ["Calculado", <Cents cents={line.calculated} />],
      ["De dónde sale", line.how],
    ]}
  />
);

export const CorrectDialog = ({ receipt, line, onSave, onClose }: CorrectDialogProps): JSX.Element => {
  const now = receipt.corrections[line.id];
  const [amount, setAmount] = useState(formatCents(Math.abs(line.cents), { isShort: true }).slice(2));
  const [reason, setReason] = useState(now?.reason ?? "");
  const correction = correctionOf(line, { amount, reason });
  return (
    <SaveDialog
      {...{ title: `Corregir: ${line.name}`, subtitle: plainName(receipt.employeeName), icon: "pencil" }}
      start={
        now && (
          <BackButton
            onBack={() => {
              onClose();
              onSave({ line: line.id, written: null });
            }}
          />
        )
      }
      problems={[...amountProblems("fix-amount", amount), ...reasonProblems("fix-reason", reason)]}
      onSave={() => correction && onSave(correction)}
      onClose={onClose}
    >
      <Origin line={line} />
      <AmountField
        {...{ id: "fix-amount", label: "Importe corregido", value: amount, maxLength: 18, affix: "$" }}
        {...{ isNumeric: true, onInput: setAmount }}
      />
      <TextField
        {...{ id: "fix-reason", label: "Por qué", value: reason, maxLength: 200 }}
        placeholder="Ej.: dos de las horas fueron un domingo"
        onInput={setReason}
      />
      {again}
    </SaveDialog>
  );
};

// RF-RS-04 RF-RS-05 RF-RS-18: the amounts of the month that the application does not work out, and the window to write each.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { canDo } from "@domain/Access/canDo";
import type { ReceiptDetail } from "@modules/payslip/shared/receiptViews";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Button, Card, type FormProblem, Setting } from "@modules/ui-kit/client/ui/index";
import { amountProblems } from "../amountProblems";
import { type AmountId, amountHints, amountNames, sayAmount } from "../amountTexts";
import { saveAmounts } from "../api";
import type { OpenReceipt } from "../createReceipt";
import { formatCents } from "../formatCents";
import { plainName } from "../plainName";
import { typedHundredths } from "../typedHundredths";
import { AmountField } from "./AmountField";
import { SaveDialog } from "./SaveDialog";
import styles from "../Payslips.module.css";

interface AmountDialogProps {
  id: AmountId;
  receipt: ReceiptDetail;
  // Undefined takes it off.
  onSave: (cents: number | undefined) => void;
  onClose: () => void;
}

const Hint = ({ id }: { id: AmountId }): JSX.Element | null => {
  const hint = amountHints[id];
  return hint ? <span class={text.quiet}>{hint}</span> : null;
};

// Its line is no longer in the month: there is nothing to write, only to take it off.
const StrayDialog = ({ id, receipt, onSave, onClose }: AmountDialogProps): JSX.Element => (
  <SaveDialog
    {...{ title: amountNames[id], subtitle: plainName(receipt.employeeName), icon: "calculator", onClose }}
    {...{ saveText: "Sacarlo", onSave: () => onSave(undefined) }}
  >
    <span class={text.quiet}>{`Dice ${sayAmount(receipt.amounts[id])} y ya no va en este mes.`}</span>
  </SaveDialog>
);

// The others wait for the ones that have to be taken off: the server takes none until then.
const waiting = (id: string): FormProblem => ({
  ...{ id, name: "" },
  line: "Primero sacá el importe que ya no va en este mes.",
});

const AmountDialog = ({ id, receipt, onSave, onClose }: AmountDialogProps): JSX.Element => {
  const now = receipt.amounts[id];
  const [typed, setTyped] = useState(now ? formatCents(now, { isShort: true }).slice(2) : "");
  const isWaiting = receipt.strayAmounts.length > 0;
  const none = (): void => {
    onClose();
    onSave(0);
  };
  return (
    <SaveDialog
      {...{ title: amountNames[id], subtitle: plainName(receipt.employeeName), icon: "calculator", onClose }}
      start={
        !isWaiting && (
          <Button variant="plain" onClick={none}>
            No corresponde
          </Button>
        )
      }
      problems={isWaiting ? [waiting("month-amount")] : amountProblems("month-amount", typed)}
      onSave={() => onSave(typedHundredths(typed.trim()) ?? undefined)}
    >
      <Hint id={id} />
      <AmountField
        {...{ id: "month-amount", label: "Importe del mes", value: typed, maxLength: 18, affix: "$" }}
        {...{ isNumeric: true, onInput: setTyped }}
      />
    </SaveDialog>
  );
};

const save = (open: OpenReceipt, id: AmountId, cents: number | undefined): void => {
  const { askedAmounts, amounts } = open.receipt.value;
  // A «No corresponde» of a line that is no longer in the month goes with it.
  const isAsked = (one: string): boolean => (askedAmounts as string[]).includes(one);
  const others = Object.entries(amounts).filter(([other]) => other !== id && isAsked(other));
  const written = Object.fromEntries([...others, ...(cents === undefined ? [] : [[id, cents] as const])]);
  void open.act((ref, key) => saveAmounts({ ...ref, amounts: written }, key), {
    ...{ failed: `No se pudo guardar «${amountNames[id]}»`, saved: `Se guardó «${amountNames[id]}»` },
  });
};

export const MonthAmountsCard = ({ open }: { open: OpenReceipt }): JSX.Element | null => {
  const [asked, setAsked] = useState<AmountId | null>(null);
  const receipt = open.receipt.value;
  const { askedAmounts, amounts } = receipt;
  if (askedAmounts.length === 0) return null;
  const Dialog = asked && receipt.strayAmounts.includes(asked) ? StrayDialog : AmountDialog;
  return (
    <Card title="Lo que pone el contador">
      <div class={styles.data}>
        {askedAmounts.map((id) => (
          <Setting
            key={id}
            name={amountNames[id]}
            detail={sayAmount(amounts[id])}
            control={
              canDo("payroll.review") && (
                <Button size="sm" class={styles.same} onClick={() => setAsked(id)}>
                  {amounts[id] === undefined ? "Completar" : "Actualizar"}
                </Button>
              )
            }
          />
        ))}
      </div>
      {asked && (
        <Dialog
          {...{ id: asked, receipt }}
          onSave={(cents) => save(open, asked, cents)}
          onClose={() => setAsked(null)}
        />
      )}
    </Card>
  );
};

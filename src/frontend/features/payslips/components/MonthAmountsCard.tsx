// RF-RS-04 RF-RS-05 RF-RS-18: the amounts of the month that the application does not work out, and the window to write each.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { canDo } from "@domain/Access/canDo";
import type { ReceiptDetail } from "@modules/payslip/shared/receiptViews";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Button, Card, Setting } from "@modules/ui-kit/client/ui/index";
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

const AmountDialog = ({ id, receipt, onSave, onClose }: AmountDialogProps): JSX.Element => {
  const now = receipt.amounts[id];
  const [typed, setTyped] = useState(now ? formatCents(now, { isShort: true }).slice(2) : "");
  const cents = typedHundredths(typed.trim());
  const hasNoPlace = receipt.problems.includes("amounts");
  const other = (): void => {
    onClose();
    onSave(hasNoPlace ? undefined : 0);
  };
  return (
    <SaveDialog
      {...{ title: amountNames[id], subtitle: plainName(receipt.employeeName), icon: "calculator", onClose }}
      start={
        <Button variant="plain" onClick={other}>
          {hasNoPlace ? "Sacarlo" : "No corresponde"}
        </Button>
      }
      onSave={cents === null || hasNoPlace ? null : () => onSave(cents)}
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
                  {amounts[id] === undefined ? "Completar" : "Cambiar"}
                </Button>
              )
            }
          />
        ))}
      </div>
      {asked && (
        <AmountDialog
          {...{ id: asked, receipt }}
          onSave={(cents) => save(open, asked, cents)}
          onClose={() => setAsked(null)}
        />
      )}
    </Card>
  );
};

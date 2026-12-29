// RF-RS-04 RF-RS-05 RF-RS-18: the amounts of the month that the application does not work out, and the window to write each.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { canDo } from "@domain/Access/canDo";
import type { ReceiptDetail } from "@modules/payslip/shared/receiptViews";
import { Button, Card, Setting } from "@modules/ui-kit/client/ui/index";
import { type AmountId, amountNames, sayAmount } from "../amountTexts";
import { saveAmounts } from "../api";
import type { OpenReceipt } from "../createReceipt";
import { formatCents } from "../formatCents";
import { plainName } from "../plainName";
import { typedHundredths } from "../typedHundredths";
import { AmountField } from "./AmountField";
import { SaveDialog } from "./SaveDialog";

interface AmountDialogProps {
  id: AmountId;
  receipt: ReceiptDetail;
  // Undefined takes it off.
  onSave: (cents: number | undefined) => void;
  onClose: () => void;
}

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
      <AmountField
        {...{ id: "month-amount", label: "Importe del mes", value: typed, maxLength: 18, affix: "$" }}
        {...{ isNumeric: true, onInput: setTyped }}
      />
    </SaveDialog>
  );
};

export const MonthAmountsCard = ({ open }: { open: OpenReceipt }): JSX.Element | null => {
  const [asked, setAsked] = useState<AmountId | null>(null);
  const receipt = open.receipt.value;
  const { askedAmounts, amounts } = receipt;
  if (askedAmounts.length === 0) return null;
  const save = (id: AmountId, cents: number | undefined): void => {
    const others = Object.entries(amounts).filter(([other]) => other !== id);
    const written = Object.fromEntries([...others, ...(cents === undefined ? [] : [[id, cents] as const])]);
    void open.act((ref, key) => saveAmounts({ ...ref, amounts: written }, key), {
      ...{ failed: `No se pudo guardar «${amountNames[id]}»`, saved: `Se guardó «${amountNames[id]}»` },
    });
  };
  return (
    <Card title="Lo que pone el contador">
      <div>
        {askedAmounts.map((id) => (
          <Setting
            key={id}
            name={amountNames[id]}
            detail={sayAmount(amounts[id])}
            control={
              canDo("payroll.review") && (
                <Button size="sm" onClick={() => setAsked(id)}>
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
          onSave={(cents) => save(asked, cents)}
          onClose={() => setAsked(null)}
        />
      )}
    </Card>
  );
};
